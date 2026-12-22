import React, { useMemo } from 'react';
import type { CameraMove, EnvironmentId, TimeOfDay } from '../../shared/types';
import { SKY, cameraState, clampNum, mulberry32, rgba, shade, tween, type SkyPalette } from './helpers';

interface EnvProps {
  environment: EnvironmentId;
  timeOfDay: TimeOfDay;
  camera: CameraMove;
  progress: number; // 0..1 scene progress
  width: number;
  height: number;
  weather?: 'clear' | 'storm' | 'wind' | 'rain';
  enabled: boolean;
}

function layerTransform(cam: { x: number; y: number; scale: number; rotate: number }, factor: number, W: number, H: number): string {
  const s = 1 + (cam.scale - 1) * factor;
  const x = cam.x * factor;
  const y = cam.y * factor;
  const r = cam.rotate * factor;
  return `translate(${W / 2 + x} ${H / 2 + y}) rotate(${r}) scale(${s}) translate(${-W / 2} ${-H / 2})`;
}

function Stars({ W, H, count = 70, seed = 7, maxY = 0.55, opacity = 0.8 }: { W: number; H: number; count?: number; seed?: number; maxY?: number; opacity?: number }) {
  const stars = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: count }, () => ({
      x: rand() * W,
      y: rand() * H * maxY,
      r: 0.7 + rand() * 2.2,
      o: (0.25 + rand() * 0.75) * opacity,
    }));
  }, [W, H, count, seed, maxY, opacity]);
  return (
    <g>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff4d8" opacity={s.o} />
      ))}
    </g>
  );
}

function Glow({ cx, cy, r, color, opacity = 0.5, id }: { cx: number; cy: number; r: number; color: string; opacity?: number; id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={color} stopOpacity={opacity} />
          <stop offset="45%" stopColor={color} stopOpacity={opacity * 0.35} />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </>
  );
}

function ArchWindow({ x, y, w, h, skyTop, skyBot, frame, id, moon = false }: { x: number; y: number; w: number; h: number; skyTop: string; skyBot: string; frame: string; id: string; moon?: boolean }) {
  const r = w / 2;
  const d = `M ${x} ${y + h} L ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} L ${x + w} ${y + h} Z`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <clipPath id={`${id}_clip`}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={`url(#${id})`} />
      <g clipPath={`url(#${id}_clip)`}>
        <Stars W={x + w} H={y + h} count={14} seed={Math.round(x)} maxY={(h / (y + h)) * 0.9} opacity={0.75} />
        {moon && <circle cx={x + w * 0.68} cy={y + h * 0.28} r={Math.min(w, h) * 0.09} fill="#f4ecd8" opacity={0.9} />}
      </g>
      <path d={d} fill="none" stroke={frame} strokeWidth={Math.max(3, w * 0.035)} />
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={frame} strokeWidth={Math.max(2, w * 0.022)} opacity={0.8} />
      <line x1={x} y1={y + h * 0.55} x2={x + w} y2={y + h * 0.55} stroke={frame} strokeWidth={Math.max(2, w * 0.022)} opacity={0.8} />
    </g>
  );
}

function CornerColumns({ W, H, color, hi, vertical }: { W: number; H: number; color: string; hi: string; vertical: boolean }) {
  const cw = vertical ? W * 0.06 : W * 0.045;
  return (
    <g>
      {[0, 1].map((side) => {
        const x = side === 0 ? 0 : W - cw;
        return (
          <g key={side}>
            <rect x={x} y={0} width={cw} height={H} fill={color} />
            <rect x={side === 0 ? x + cw * 0.62 : x} y={0} width={cw * 0.38} height={H} fill={hi} opacity={0.45} />
            {Array.from({ length: 10 }, (_, i) => (
              <line key={i} x1={x + cw * 0.2} y1={(H / 10) * i} x2={x + cw * 0.2} y2={(H / 10) * (i + 1)} stroke="#000" strokeWidth={2} opacity={0.18} />
            ))}
          </g>
        );
      })}
    </g>
  );
}

function LibraryEnv({ W, H, pal, idp, vertical, weather }: { W: number; H: number; pal: SkyPalette; idp: string; vertical: boolean; weather?: string }) {
  const warm = pal.warm;
  const wood = '#1d140e';
  const woodHi = '#3a2819';
  const gold = '#c89b4a';
  const windows = vertical ? [0.34, 0.5, 0.66] : [0.3, 0.5, 0.7];
  return (
    <g>
      {/* back wall */}
      <rect x={-W * 0.15} y={-H * 0.15} width={W * 1.3} height={H * 1.3} fill="#0a1220" />
      <rect x={-W * 0.15} y={-H * 0.15} width={W * 1.3} height={H * 0.9} fill={`url(#${idp}_wall)`} />
      {windows.map((u, i) => {
        const ww = vertical ? W * 0.15 : W * 0.095;
        const wh = vertical ? H * 0.3 : H * 0.46;
        return <ArchWindow key={i} x={W * u - ww / 2} y={H * 0.12} w={ww} h={wh} skyTop={pal.top} skyBot={pal.bottom} frame={gold} id={`${idp}_win${i}`} moon={i === 1} />;
      })}
      {/* window light shafts */}
      {windows.map((u, i) => (
        <polygon key={`ray${i}`} points={`${W * u - 30},${H * 0.2} ${W * u + 40},${H * 0.2} ${W * u + W * 0.16},${H * 0.92} ${W * u - W * 0.08},${H * 0.92}`} fill={i === 1 ? rgba('#ffd9a0', 0.07) : rgba('#a9c4e6', 0.045)} />
      ))}
      {/* gallery arches */}
      {vertical ? (
        <>
          <rect x={-W * 0.15} y={H * 0.42} width={W * 1.3} height={H * 0.05} fill={woodHi} />
          {[0.2, 0.8].map((u, i) => (
            <g key={i}>
              <rect x={W * u - W * 0.09} y={H * 0.07} width={W * 0.18} height={H * 0.44} fill={i === 0 ? '#0e1626' : '#0b1322'} />
              {Array.from({ length: 6 }, (_, r) => (
                <g key={r}>
                  <rect x={W * u - W * 0.085} y={H * (0.1 + r * 0.06)} width={W * 0.17} height={H * 0.01} fill={woodHi} />
                  {Array.from({ length: 7 }, (_, b) => {
                    const bw = W * 0.014;
                    const bh = H * (0.025 + ((r * 7 + b * 3) % 5) * 0.004);
                    return <rect key={b} x={W * u - W * 0.075 + b * W * 0.021} y={H * (0.1 + r * 0.06) - bh} width={bw} height={bh} fill={['#7b3a2c', '#2f5360', '#8b7238', '#3c3a63', '#6a4b2e'][(r + b) % 5]} opacity={0.8} />;
                  })}
                </g>
              ))}
            </g>
          ))}
          <rect x={W * 0.07} y={H * 0.07} width={W * 0.86} height={H * 0.03} fill={woodHi} />
          <rect x={W * 0.07} y={H * 0.48} width={W * 0.86} height={H * 0.022} fill={woodHi} />
        </>
      ) : (
        <>
          {[0.035, 0.155, 0.845, 0.965].map((u, i) => (
            <g key={i}>
              <rect x={W * u - W * 0.052} y={H * 0.06} width={W * 0.104} height={H * 0.66} fill={i < 2 ? '#101a2b' : '#0c1524'} />
              {Array.from({ length: 7 }, (_, r) => (
                <g key={r}>
                  <rect x={W * u - W * 0.05} y={H * (0.1 + r * 0.075)} width={W * 0.1} height={H * 0.012} fill={woodHi} />
                  {Array.from({ length: 8 }, (_, b) => {
                    const bw = W * 0.009;
                    const bh = H * (0.03 + ((r * 5 + b * 3) % 5) * 0.0045);
                    return <rect key={b} x={W * u - W * 0.046 + b * W * 0.0117} y={H * (0.1 + r * 0.075) - bh} width={bw} height={bh} fill={['#7b3a2c', '#2f5360', '#8b7238', '#3c3a63', '#6a4b2e', '#365a44'][(r * 2 + b) % 6]} opacity={0.82} />;
                  })}
                </g>
              ))}
            </g>
          ))}
          {/* carved frieze */}
          <rect x={W * 0.23} y={H * 0.045} width={W * 0.54} height={H * 0.028} fill={woodHi} />
          <rect x={W * 0.23} y={H * 0.075} width={W * 0.54} height={H * 0.006} fill={gold} opacity={0.5} />
        </>
      )}
      {/* columns midground */}
      {!vertical && [0.275, 0.725].map((u, i) => (
        <g key={`col${i}`}>
          <rect x={W * u - W * 0.022} y={H * 0.02} width={W * 0.044} height={H * 0.8} fill="#162235" />
          <rect x={W * u - W * 0.016} y={H * 0.02} width={W * 0.01} height={H * 0.8} fill="#33465e" opacity={0.6} />
          <rect x={W * u - W * 0.034} y={H * 0.02} width={W * 0.068} height={H * 0.035} fill="#243349" />
          <rect x={W * u - W * 0.034} y={H * 0.8} width={W * 0.068} height={H * 0.04} fill="#243349" />
          <Glow cx={W * u + W * 0.055} cy={H * 0.33} r={H * 0.14} color={warm} opacity={0.5} id={`${idp}_lamp${i}`} />
          <circle cx={W * u + W * 0.055} cy={H * 0.33} r={H * 0.014} fill="#ffe0a8" />
          <line x1={W * u + W * 0.055} y1={H * 0.01} x2={W * u + W * 0.055} y2={H * 0.318} stroke={gold} strokeWidth={2} opacity={0.7} />
        </g>
      ))}
      {vertical && (
        <>
          <Glow cx={W * 0.15} cy={H * 0.36} r={H * 0.13} color={warm} opacity={0.55} id={`${idp}_vlamp1`} />
          <Glow cx={W * 0.85} cy={H * 0.36} r={H * 0.13} color={warm} opacity={0.55} id={`${idp}_vlamp2`} />
          <circle cx={W * 0.15} cy={H * 0.36} r={W * 0.022} fill="#ffe0a8" />
          <circle cx={W * 0.85} cy={H * 0.36} r={W * 0.022} fill="#ffe0a8" />
        </>
      )}
      {/* floor */}
      <rect x={-W * 0.15} y={H * (vertical ? 0.68 : 0.7)} width={W * 1.3} height={H * 0.5} fill={`url(#${idp}_floor)`} />
      <rect x={-W * 0.15} y={H * (vertical ? 0.68 : 0.7)} width={W * 1.3} height={H * 0.012} fill={gold} opacity={0.35} />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={W * (0.08 + i * 0.12)} y1={H * (vertical ? 0.7 : 0.72)} x2={W * (i - 1) * 0.2 + W * 0.1} y2={H} stroke="#000" opacity={0.18} strokeWidth={2} />
      ))}
      {/* desk with scrolls */}
      <g>
        <rect x={W * 0.36} y={H * 0.72} width={W * 0.28} height={H * 0.035} rx={6} fill={wood} />
        <rect x={W * 0.385} y={H * 0.755} width={W * 0.012} height={H * 0.11} fill={wood} />
        <rect x={W * 0.605} y={H * 0.755} width={W * 0.012} height={H * 0.11} fill={wood} />
        <rect x={W * 0.45} y={H * 0.704} width={W * 0.11} height={H * 0.016} rx={8} fill="#e7d6ae" transform={`rotate(-4 ${W * 0.5} ${H * 0.71})`} />
        <rect x={W * 0.512} y={H * 0.698} width={W * 0.005} height={H * 0.024} fill={gold} />
        <Glow cx={W * 0.59} cy={H * 0.68} r={H * 0.1} color={warm} opacity={0.6} id={`${idp}_candle`} />
        <rect x={W * 0.587} y={H * 0.672} width={W * 0.008} height={H * 0.05} fill="#e8d8b4" />
        <ellipse cx={W * 0.591} cy={H * 0.662} rx={W * 0.005} ry={H * 0.018} fill="#ffd27d" />
      </g>
      {weather === 'storm' && <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill="#02050c" opacity={0.35} />}
    </g>
  );
}

function SeaEnv({ W, H, pal, idp, vertical, progress, weather }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean; progress: number; weather?: string }) {
  const horizon = H * (vertical ? 0.56 : 0.58);
  const sunX = W * 0.7;
  const sunY = horizon - H * 0.15;
  const wave = (row: number) => {
    const baseY = horizon + (H - horizon) * (row / 5) * 0.95;
    const amp = (H * 0.008 + row * H * 0.004) * (weather === 'storm' ? 2.2 : 1);
    const shift = Math.sin(progress * Math.PI * 2 + row * 1.7) * W * 0.02;
    let d = `M ${-W * 0.2 + shift} ${baseY}`;
    const segs = 10;
    for (let i = 0; i < segs; i++) {
      const x1 = -W * 0.2 + shift + (W * 1.4 * (i + 0.5)) / segs;
      const x2 = -W * 0.2 + shift + (W * 1.4 * (i + 1)) / segs;
      const dir = (i + row) % 2 === 0 ? -1 : 1;
      d += ` Q ${x1} ${baseY + amp * dir} ${x2} ${baseY + amp * 0.15}`;
    }
    d += ` L ${W * 1.3} ${H * 1.2} L ${-W * 0.2} ${H * 1.2} Z`;
    return d;
  };
  const shipX = W * (vertical ? 0.5 : 0.66);
  const shipY = horizon - H * 0.005;
  const s = Math.min(W, H) / 1080;
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={horizon + H * 0.22} fill={`url(#${idp}_sky)`} />
      {pal.isNight ? <Stars W={W} H={H} count={80} seed={12} maxY={horizon / H * 0.95} /> : null}
      <Glow cx={sunX} cy={sunY} r={H * 0.34} color={pal.glow} opacity={0.55} id={`${idp}_sunglow`} />
      <circle cx={sunX} cy={sunY} r={H * 0.065} fill={pal.sun} opacity={0.95} />
      {/* clouds */}
      {Array.from({ length: 6 }, (_, i) => {
        const cx = ((i * 0.23 + 0.08 + progress * 0.012 * (i % 2 ? 1 : -1)) % 1.1) * W;
        const cy = H * (0.1 + (i * 0.09) % 0.32);
        return (
          <g key={i} opacity={weather === 'storm' ? 0.85 : 0.42}>
            <ellipse cx={cx} cy={cy} rx={W * 0.13} ry={H * (weather === 'storm' ? 0.045 : 0.024)} fill={weather === 'storm' ? '#141c2c' : pal.haze} />
            <ellipse cx={cx + W * 0.06} cy={cy + H * 0.012} rx={W * 0.09} ry={H * 0.02} fill={weather === 'storm' ? '#0b1220' : shade(pal.haze, 0.15)} opacity={0.7} />
          </g>
        );
      })}
      {/* horizon haze */}
      <rect x={-W * 0.2} y={horizon - H * 0.035} width={W * 1.4} height={H * 0.07} fill={pal.haze} opacity={0.35} />
      {/* distant island */}
      <path d={`M ${W * 0.02} ${horizon} Q ${W * 0.1} ${horizon - H * 0.055} ${W * 0.2} ${horizon} Z`} fill={pal.landFar} opacity={0.7} />
      <path d={`M ${W * 0.78} ${horizon} Q ${W * 0.88} ${horizon - H * 0.04} ${W * 0.98} ${horizon} Z`} fill={pal.landFar} opacity={0.6} />
      {/* sea base */}
      <rect x={-W * 0.2} y={horizon} width={W * 1.4} height={H * 1.2 - horizon} fill={`url(#${idp}_sea)`} />
      {/* sun reflection */}
      <polygon points={`${sunX - W * 0.03},${horizon} ${sunX + W * 0.03},${horizon} ${sunX + W * 0.11},${H} ${sunX - W * 0.11},${H}`} fill={`url(#${idp}_reflection)`} opacity={0.55} />
      {[0, 1, 2, 3, 4].map((r) => (
        <path key={r} d={wave(r)} fill={shade(pal.landFar, r * -0.04)} opacity={0.86 - r * 0.04} />
      ))}
      {/* wave crest lines */}
      {Array.from({ length: 12 }, (_, i) => {
        const x = ((i * 0.097 + progress * (0.02 + (i % 3) * 0.012)) % 1.1) * W - W * 0.05;
        const y = horizon + (H - horizon) * (0.12 + ((i * 0.37) % 0.8));
        return <path key={i} d={`M ${x} ${y} q ${W * 0.025} -${H * 0.01} ${W * 0.05} 0`} stroke={rgba('#f2e3c5', 0.35)} strokeWidth={2} fill="none" />;
      })}
      {/* ship silhouette */}
      <g transform={`translate(${shipX} ${shipY}) rotate(${Math.sin(progress * Math.PI * 2) * (weather === 'storm' ? 2.5 : 1.1)})`} opacity={0.92}>
        <path d={`M ${-W * 0.085} 0 Q ${-W * 0.07} ${H * 0.03} ${-W * 0.045} ${H * 0.034} L ${W * 0.05} ${H * 0.034} Q ${W * 0.078} ${H * 0.03} ${W * 0.095} 0 Z`} fill="#0a111d" />
        <rect x={-W * 0.075} y={-H * 0.006} width={W * 0.15} height={H * 0.008} fill="#0a111d" />
        {[0.0, -0.035, 0.035].map((off, i) => {
          const mastX = off * W;
          const mastH = H * [0.19, 0.145, 0.125][i];
          return (
            <g key={i}>
              <line x1={mastX} y1={0} x2={mastX} y2={-mastH} stroke="#0a111d" strokeWidth={Math.max(4, 5 * s)} />
              <path d={`M ${mastX} ${-mastH + H * 0.03} L ${mastX + W * 0.045} ${-H * 0.035} L ${mastX} ${-H * 0.02} Z`} fill={shade('#d8c7a0', -0.15)} opacity={0.8} />
              <path d={`M ${mastX - W * 0.004} ${-mastH + H * 0.035} L ${mastX - W * 0.04} ${-H * 0.045} L ${mastX - W * 0.004} ${-H * 0.028} Z`} fill={shade(pal.haze, 0.1)} opacity={0.72} />
              <path d={`M ${mastX} ${-mastH + H * 0.075} L ${mastX + W * 0.036} ${-H * 0.03} L ${mastX} ${-H * 0.028} Z`} fill="#cbb78d" opacity={0.65} />
              <line x1={mastX - W * 0.05} y1={-mastH + H * 0.02} x2={mastX + W * 0.05} y2={-mastH + H * 0.02} stroke="#0a111d" strokeWidth={3} />
            </g>
          );
        })}
        <line x1={-W * 0.08} y1={-H * 0.012} x2={-W * 0.13} y2={-H * 0.06} stroke="#0a111d" strokeWidth={3} />
      </g>
      {/* foreground waves */}
      <path d={`M ${-W * 0.2} ${H * 0.9} Q ${W * 0.2} ${H * 0.84 + Math.sin(progress * 7) * 8} ${W * 0.5} ${H * 0.92} T ${W * 1.2} ${H * 0.9} L ${W * 1.2} ${H * 1.2} L ${-W * 0.2} ${H * 1.2} Z`} fill={pal.foreground} opacity={0.9} />
    </g>
  );
}

function DesertEnv({ W, H, pal, idp, vertical, progress }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean; progress: number }) {
  const horizon = H * 0.62;
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill={`url(#${idp}_sky)`} />
      {pal.isNight && <Stars W={W} H={H} count={90} seed={31} maxY={0.6} />}
      <Glow cx={W * 0.68} cy={H * 0.3} r={H * 0.38} color={pal.glow} opacity={0.55} id={`${idp}_sung`} />
      <circle cx={W * 0.68} cy={H * 0.3} r={H * 0.075} fill={pal.sun} />
      {/* pyramids */}
      {[
        { x: 0.22, s: 1.0 },
        { x: 0.4, s: 0.72 },
        { x: 0.52, s: 0.52 },
      ].map((p, i) => {
        const base = horizon + H * 0.02;
        const h = H * 0.3 * p.s;
        const half = W * 0.13 * p.s;
        const cx = W * p.x;
        return (
          <g key={i}>
            <polygon points={`${cx - half},${base} ${cx},${base - h} ${cx + half * 0.5},${base}`} fill={pal.landFar} />
            <polygon points={`${cx},${base - h} ${cx + half},${base} ${cx + half * 0.5},${base}`} fill={shade(pal.landFar, -0.35)} />
            <line x1={cx} y1={base - h} x2={cx + half * 0.5} y2={base} stroke={rgba(pal.warm, 0.35)} strokeWidth={2} />
          </g>
        );
      })}
      {/* dunes */}
      <path d={`M ${-W * 0.2} ${horizon + H * 0.02} C ${W * 0.15} ${horizon - H * 0.09} ${W * 0.3} ${horizon + H * 0.08} ${W * 0.55} ${horizon + H * 0.01} C ${W * 0.75} ${horizon - H * 0.05} ${W * 0.9} ${horizon + H * 0.05} ${W * 1.2} ${horizon} L ${W * 1.2} ${H * 1.2} L ${-W * 0.2} ${H * 1.2} Z`} fill={shade('#8a5a3a', -0.25)} opacity={0.8} />
      <path d={`M ${-W * 0.2} ${H * 0.76} C ${W * 0.2} ${H * 0.66} ${W * 0.45} ${H * 0.86} ${W * 0.7} ${H * 0.76} C ${W * 0.9} ${H * 0.68 + Math.sin(progress * 2) * 4} ${W * 1.05} ${H * 0.8} ${W * 1.25} ${H * 0.75} L ${W * 1.25} ${H * 1.2} L ${-W * 0.2} ${H * 1.2} Z`} fill="#6b4630" />
      <path d={`M ${-W * 0.2} ${H * 0.9} C ${W * 0.25} ${H * 0.82} ${W * 0.55} ${H * 0.96} ${W * 0.85} ${H * 0.88} C ${W * 1.0} ${H * 0.84} ${W * 1.1} ${H * 0.9} ${W * 1.25} ${H * 0.88} L ${W * 1.25} ${H * 1.2} L ${-W * 0.2} ${H * 1.2} Z`} fill="#3a2519" />
      {/* ruined columns */}
      {[0.78, 0.84, 0.9].map((u, i) => {
        const h = H * (0.16 - i * 0.03);
        return (
          <g key={i} opacity={0.9}>
            <rect x={W * u} y={H * 0.8 - h} width={W * 0.018} height={h} fill="#34231a" />
            <rect x={W * u - W * 0.006} y={H * 0.8 - h - 4} width={W * 0.03} height={8} fill="#4a3224" />
          </g>
        );
      })}
      {/* palms */}
      {[0.08, 0.93].map((u, i) => (
        <g key={i} transform={`translate(${W * u} ${H * 0.86})`}>
          <path d={`M 0 0 C ${i ? -18 : 18} -${H * 0.12} ${i ? -8 : 8} -${H * 0.24} ${i ? -22 : 22} -${H * 0.32}`} stroke="#160f0b" strokeWidth={Math.max(7, W * 0.009)} fill="none" />
          {[-1, -0.5, 0, 0.5, 1].map((k, j) => (
            <path key={j} d={`M ${i ? -22 : 22} -${H * 0.32} Q ${(i ? -22 : 22) + k * W * 0.08} -${H * 0.4} ${(i ? -22 : 22) + k * W * 0.14} -${H * 0.28}`} stroke="#160f0b" strokeWidth={Math.max(4, W * 0.006)} fill="none" strokeLinecap="round" />
          ))}
        </g>
      ))}
    </g>
  );
}

function TempleEnv({ W, H, pal, idp, vertical }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean }) {
  const baseY = H * 0.78;
  const topY = H * 0.2;
  const cols = vertical ? 4 : 7;
  const left = vertical ? 0.12 : 0.18;
  const right = vertical ? 0.88 : 0.82;
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill={`url(#${idp}_sky)`} />
      {pal.isNight && <Stars W={W} H={H} count={90} seed={54} maxY={0.6} />}
      <Glow cx={W * 0.5} cy={H * 0.45} r={H * 0.5} color={pal.glow} opacity={0.35} id={`${idp}_templeglow`} />
      {/* distant hills */}
      <path d={`M ${-W * 0.2} ${baseY} Q ${W * 0.15} ${H * 0.6} ${W * 0.4} ${baseY} T ${W * 0.9} ${baseY} T ${W * 1.3} ${baseY} L ${W * 1.3} ${H * 1.2} L ${-W * 0.2} ${H * 1.2} Z`} fill={pal.landFar} opacity={0.5} />
      {/* temple facade */}
      <polygon points={`${W * 0.13},${topY + H * 0.08} ${W * 0.5},${topY - H * 0.06} ${W * 0.87},${topY + H * 0.08}`} fill="#3a3830" />
      <polygon points={`${W * 0.17},${topY + H * 0.075} ${W * 0.5},${topY - H * 0.035} ${W * 0.83},${topY + H * 0.075}`} fill={shade('#4c4636', 0.08)} />
      <rect x={W * 0.13} y={topY + H * 0.08} width={W * 0.74} height={H * 0.055} fill="#2c2b25" />
      <rect x={W * 0.13} y={topY + H * 0.135} width={W * 0.74} height={H * 0.018} fill={rgba(pal.warm, 0.35)} />
      {/* inner cella glow */}
      <rect x={W * 0.24} y={topY + H * 0.155} width={W * 0.52} height={baseY - topY - H * 0.155} fill="#0b1018" />
      <Glow cx={W * 0.5} cy={baseY - H * 0.2} r={H * 0.22} color={pal.warm} opacity={0.6} id={`${idp}_cella`} />
      <rect x={W * 0.43} y={baseY - H * 0.26} width={W * 0.14} height={H * 0.26} fill={rgba(pal.warm, 0.16)} />
      {/* columns */}
      {Array.from({ length: cols }, (_, i) => {
        const u = cols <= 1 ? 0.5 : left + ((right - left) * i) / (cols - 1);
        const cw = vertical ? W * 0.075 : W * 0.05;
        const y0 = topY + H * 0.15;
        const ch = baseY - y0;
        return (
          <g key={i}>
            <rect x={W * u - cw / 2} y={y0} width={cw} height={ch} fill={`url(#${idp}_col)`} />
            {Array.from({ length: 3 }, (_, k) => (
              <line key={k} x1={W * u - cw / 2 + cw * (0.25 + k * 0.25)} y1={y0 + 10} x2={W * u - cw / 2 + cw * (0.25 + k * 0.25)} y2={y0 + ch - 10} stroke="#000" opacity={0.22} strokeWidth={2} />
            ))}
            <rect x={W * u - cw * 0.7} y={y0 - H * 0.018} width={cw * 1.4} height={H * 0.02} fill="#595243" />
            <rect x={W * u - cw * 0.7} y={y0 + ch} width={cw * 1.4} height={H * 0.02} fill="#595243" />
          </g>
        );
      })}
      {/* steps */}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={W * (0.07 - i * 0.03)} y={baseY + H * 0.016 * i} width={W * (0.86 + i * 0.06)} height={H * 0.022} fill={shade('#575043', -i * 0.06)} />
      ))}
      {/* braziers */}
      {[0.08, 0.92].map((u, i) => (
        <g key={i}>
          <Glow cx={W * u} cy={H * 0.66} r={H * 0.16} color={pal.warm} opacity={0.65} id={`${idp}_brazier${i}`} />
          <rect x={W * u - W * 0.008} y={H * 0.68} width={W * 0.016} height={H * 0.11} fill="#0c0e14" />
          <ellipse cx={W * u} cy={H * 0.675} rx={W * 0.028} ry={H * 0.014} fill="#161a22" />
          <ellipse cx={W * u} cy={H * 0.655} rx={W * 0.012} ry={H * 0.03} fill="#ffbc63" />
        </g>
      ))}
    </g>
  );
}

function CityEnv({ W, H, pal, idp, vertical, progress }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean; progress: number }) {
  const ground = H * 0.84;
  const rand = mulberry32(143);
  const buildings = useMemo(() => {
    const arr: { x: number; w: number; h: number; kind: number; lit: number[] }[] = [];
    let cursor = -0.1;
    while (cursor < 1.1) {
      const w = 0.045 + rand() * 0.06;
      const h = 0.12 + rand() * 0.2;
      arr.push({ x: cursor, w, h, kind: Math.floor(rand() * 5), lit: Array.from({ length: 10 }, () => rand()) });
      cursor += w * 0.86;
    }
    return arr;
  }, []);
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill={`url(#${idp}_sky)`} />
      {pal.isNight && <Stars W={W} H={H} count={80} seed={77} maxY={0.55} />}
      <Glow cx={W * 0.28} cy={H * 0.26} r={H * 0.3} color={pal.glow} opacity={0.45} id={`${idp}_moong`} />
      <circle cx={W * 0.28} cy={H * 0.24} r={H * 0.055} fill={pal.sun} opacity={0.9} />
      {/* smoke */}
      {[0.2, 0.55, 0.8].map((u, i) => (
        <ellipse key={i} cx={W * u + Math.sin(progress * 2 + i) * 20} cy={H * (0.3 - i * 0.04)} rx={W * 0.09} ry={H * 0.045} fill={rgba(pal.haze, 0.22)} />
      ))}
      {/* distant skyline */}
      <path d={`M ${-W * 0.2} ${ground} L ${-W * 0.2} ${H * 0.65} L ${W * 0.05} ${H * 0.65} L ${W * 0.07} ${H * 0.58} L ${W * 0.11} ${H * 0.58} L ${W * 0.12} ${H * 0.65} L ${W * 0.3} ${H * 0.65} L ${W * 0.32} ${H * 0.52} L ${W * 0.36} ${H * 0.52} L ${W * 0.37} ${H * 0.65} L ${W * 0.6} ${H * 0.65} L ${W * 0.61} ${H * 0.56} L ${W * 0.66} ${H * 0.56} L ${W * 0.67} ${H * 0.65} L ${W * 0.9} ${H * 0.64} L ${W * 0.92} ${H * 0.57} L ${W * 0.96} ${H * 0.57} L ${W * 1.3} ${H * 0.65} L ${W * 1.3} ${ground} Z`} fill={shade(pal.landFar, -0.1)} opacity={0.8} />
      {/* main skyline */}
      {buildings.map((b, i) => {
        const x = W * b.x;
        const bw = W * b.w;
        const bh = H * b.h;
        const top = ground - bh;
        const fill = i % 2 ? '#131b2b' : '#0e1625';
        return (
          <g key={i}>
            <rect x={x} y={top} width={bw} height={bh + H * 0.1} fill={fill} />
            {b.kind === 0 && (
              <>
                <path d={`M ${x} ${top} Q ${x + bw / 2} ${top - bw * 0.75} ${x + bw} ${top} Z`} fill={fill} />
                <line x1={x + bw / 2} y1={top - bw * 0.75} x2={x + bw / 2} y2={top - bw * 1.05} stroke="#c9a250" strokeWidth={3} />
              </>
            )}
            {b.kind === 1 && <polygon points={`${x},${top} ${x + bw * 0.18},${top - bh * 0.25} ${x + bw * 0.82},${top - bh * 0.25} ${x + bw},${top}`} fill={fill} />}
            {b.kind === 2 && (
              <>
                <rect x={x + bw * 0.35} y={top - bh * 0.55} width={bw * 0.3} height={bh * 0.55} fill={fill} />
                <polygon points={`${x + bw * 0.35},${top - bh * 0.55} ${x + bw * 0.5},${top - bh * 0.85} ${x + bw * 0.65},${top - bh * 0.55}`} fill={fill} />
              </>
            )}
            {b.kind === 3 && <path d={`M ${x} ${top - bh * 0.15} L ${x + bw} ${top} L ${x + bw} ${top - bh * 0.1} Z`} fill={fill} />}
            {b.lit.map((l, j) =>
              l > 0.55 ? (
                <rect key={j} x={x + bw * (0.18 + (j % 3) * 0.25)} y={top + bh * (0.18 + Math.floor(j / 3) * 0.2)} width={bw * 0.09} height={bh * 0.055} fill={pal.warm} opacity={0.5 + (l - 0.55) * 0.8} />
              ) : null,
            )}
          </g>
        );
      })}
      {/* aqueduct / bridge */}
      <g opacity={0.9}>
        <rect x={-W * 0.1} y={H * 0.78} width={W * 0.45} height={H * 0.025} fill="#0c1422" />
        {Array.from({ length: 5 }, (_, i) => (
          <path key={i} d={`M ${W * (0.0 + i * 0.085)} ${H * 0.805} L ${W * (0.0 + i * 0.085)} ${H * 0.84} Q ${W * (0.0425 + i * 0.085)} ${H * 0.79} ${W * (0.085 + i * 0.085)} ${H * 0.84} L ${W * (0.085 + i * 0.085)} ${H * 0.805} Z`} fill="#0c1422" />
        ))}
      </g>
      {/* ground */}
      <rect x={-W * 0.2} y={ground} width={W * 1.4} height={H * 0.4} fill="#070d18" />
      <rect x={-W * 0.2} y={ground} width={W * 1.4} height={H * 0.55} fill={`url(#${idp}_floor)`} />
      {/* foreground rooftops */}
      <path d={`M -${W * 0.05} ${H} L ${-W * 0.05} ${H * 0.9} L ${W * 0.18} ${H * 0.86} L ${W * 0.24} ${H * 0.95} L ${W * 0.34} ${H * 0.93} L ${W * 0.36} ${H} Z`} fill="#04080f" />
      <path d={`M ${W * 1.05} ${H} L ${W * 1.05} ${H * 0.92} L ${W * 0.88} ${H * 0.87} L ${W * 0.82} ${H * 0.95} L ${W * 0.72} ${H * 0.93} L ${W * 0.7} ${H} Z`} fill="#04080f" />
    </g>
  );
}

function CatacombEnv({ W, H, pal, idp, vertical }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean }) {
  const cx = W * 0.5;
  const cy = H * (vertical ? 0.46 : 0.52);
  const arches = [1.0, 0.72, 0.5, 0.32];
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill="#070b12" />
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill={`url(#${idp}_stone)`} />
      {/* receding arches */}
      {arches.map((s, i) => {
        const aw = W * (vertical ? 0.78 : 0.56) * s;
        const ah = H * 0.86 * s;
        const top = cy - ah * 0.5;
        const d = `M ${cx - aw / 2} ${cy + ah / 2} L ${cx - aw / 2} ${top + aw / 2} A ${aw / 2} ${aw / 2} 0 0 1 ${cx + aw / 2} ${top + aw / 2} L ${cx + aw / 2} ${cy + ah / 2} Z`;
        return (
          <g key={i}>
            <path d={d} fill={['#1b2432', '#131b28', '#0d141f', '#091019'][i]} stroke={rgba('#c9a250', 0.14 + i * 0.05)} strokeWidth={i === 0 ? 14 : 8} />
            <path d={d} fill="none" stroke="#000" strokeWidth={3} opacity={0.4} />
          </g>
        );
      })}
      {/* distant light */}
      <Glow cx={cx} cy={cy} r={H * 0.32} color={pal.warm} opacity={0.3} id={`${idp}_cata_glow`} />
      <rect x={cx - W * 0.025} y={cy - H * 0.045} width={W * 0.05} height={H * 0.2} fill={rgba(pal.warm, 0.55)} />
      {/* brickwork */}
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i} opacity={0.22}>
          <line x1={-W * 0.2} y1={H * (0.12 + i * 0.13)} x2={W * 1.2} y2={H * (0.12 + i * 0.13)} stroke="#6b7a8d" strokeWidth={2} />
          {Array.from({ length: 6 }, (_, j) => (
            <line key={j} x1={W * ((i % 2 ? 0.08 : 0.0) + j * 0.2)} y1={H * (0.12 + i * 0.13)} x2={W * ((i % 2 ? 0.08 : 0.0) + j * 0.2)} y2={H * (0.25 + i * 0.13)} stroke="#6b7a8d" strokeWidth={2} />
          ))}
        </g>
      ))}
      {/* floor */}
      <rect x={-W * 0.2} y={H * 0.78} width={W * 1.4} height={H * 0.4} fill="#05090f" />
      <polygon points={`${cx - W * 0.03},${H * 0.79} ${cx + W * 0.03},${H * 0.79} ${cx + W * 0.2},${H} ${cx - W * 0.2},${H}`} fill={rgba(pal.warm, 0.16)} />
      {/* torches */}
      {[0.14, 0.86].map((u, i) => (
        <g key={i}>
          <Glow cx={W * u} cy={H * 0.4} r={H * 0.2} color={pal.warm} opacity={0.75} id={`${idp}_torch${i}`} />
          <rect x={W * u - 5} y={H * 0.42} width={10} height={H * 0.09} fill="#1b120c" />
          <ellipse cx={W * u} cy={H * 0.4} rx={W * 0.014} ry={H * 0.035} fill="#ffb651" />
          <ellipse cx={W * u} cy={H * 0.408} rx={W * 0.008} ry={H * 0.02} fill="#fff0c0" />
        </g>
      ))}
      {/* hanging chains */}
      {[0.3, 0.7].map((u, i) => (
        <g key={i} opacity={0.7}>
          {Array.from({ length: 8 }, (_, j) => (
            <ellipse key={j} cx={W * u + Math.sin(j * 0.9) * 5} cy={H * (0.02 + j * 0.028)} rx={9} ry={13} fill="none" stroke="#2e3a48" strokeWidth={4} />
          ))}
        </g>
      ))}
      {/* sarcophagi */}
      {[0.22, 0.78].map((u, i) => (
        <g key={i}>
          <rect x={W * u - W * 0.075} y={H * 0.75} width={W * 0.15} height={H * 0.06} rx={5} fill="#182233" />
          <rect x={W * u - W * 0.085} y={H * 0.73} width={W * 0.17} height={H * 0.026} rx={5} fill="#243146" />
          <rect x={W * u - W * 0.03} y={H * 0.737} width={W * 0.06} height={H * 0.012} fill={rgba(pal.warm, 0.4)} />
        </g>
      ))}
    </g>
  );
}

function StudyEnv({ W, H, pal, idp, vertical, progress }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean; progress: number }) {
  const warm = pal.warm;
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill={`url(#${idp}_studywall)`} />
      {/* panelled wall */}
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x={W * (i * 0.22 - 0.05)} y={H * 0.02} width={W * 0.19} height={H * 0.7} fill="none" stroke="#3a2b1e" strokeWidth={4} opacity={0.6} />
      ))}
      {/* big arched window */}
      <ArchWindow x={W * 0.5 - W * (vertical ? 0.18 : 0.12)} y={H * 0.1} w={W * (vertical ? 0.36 : 0.24)} h={H * 0.4} skyTop={pal.top} skyBot={pal.bottom} frame="#b58a45" id={`${idp}_studywin`} moon />
      <Glow cx={W * 0.5} cy={H * 0.3} r={H * 0.34} color={pal.glow} opacity={0.28} id={`${idp}_winlight`} />
      {/* bookshelves left & right */}
      {[0.02, 0.79].map((u, i) => (
        <g key={i}>
          <rect x={W * u} y={H * 0.12} width={W * 0.19} height={H * 0.58} fill="#180f0a" stroke="#3c2a1b" strokeWidth={5} />
          {Array.from({ length: 6 }, (_, r) => (
            <g key={r}>
              <rect x={W * u} y={H * (0.2 + r * 0.09)} width={W * 0.19} height={H * 0.012} fill="#3c2a1b" />
              {Array.from({ length: 8 }, (_, b) => {
                const bw = W * 0.017;
                const bh = H * (0.035 + ((r * 3 + b * 5 + i) % 4) * 0.006);
                return <rect key={b} x={W * u + W * 0.012 + b * W * 0.022} y={H * (0.2 + r * 0.09) - bh} width={bw} height={bh} fill={['#8a3d2e', '#365a63', '#9a7c3e', '#4b416b', '#76502f', '#3f6649'][(b + r + i) % 6]} opacity={0.9} />;
              })}
            </g>
          ))}
        </g>
      ))}
      {/* hanging lamp */}
      <line x1={W * 0.5} y1={0} x2={W * 0.5} y2={H * 0.065} stroke="#b58a45" strokeWidth={3} />
      <Glow cx={W * 0.5} cy={H * 0.08} r={H * 0.16} color={warm} opacity={0.55} id={`${idp}_hanglamp`} />
      <path d={`M ${W * 0.47} ${H * 0.085} Q ${W * 0.5} ${H * 0.055} ${W * 0.53} ${H * 0.085} L ${W * 0.515} ${H * 0.105} L ${W * 0.485} ${H * 0.105} Z`} fill="#c89b4a" />
      {/* floor */}
      <rect x={-W * 0.2} y={H * 0.72} width={W * 1.4} height={H * 0.5} fill="#130d09" />
      <rect x={-W * 0.2} y={H * 0.72} width={W * 1.4} height={H * 0.012} fill="#b58a45" opacity={0.35} />
      {/* rug */}
      <ellipse cx={W * 0.5} cy={H * 0.94} rx={W * 0.34} ry={H * 0.1} fill="#5a1f22" opacity={0.65} />
      <ellipse cx={W * 0.5} cy={H * 0.94} rx={W * 0.3} ry={H * 0.083} fill="none" stroke="#c89b4a" strokeWidth={4} opacity={0.5} />
      {/* desk */}
      <rect x={W * 0.31} y={H * 0.7} width={W * 0.38} height={H * 0.035} rx={6} fill="#2c1c12" />
      <rect x={W * 0.34} y={H * 0.735} width={W * 0.025} height={H * 0.16} fill="#22150d" />
      <rect x={W * 0.635} y={H * 0.735} width={W * 0.025} height={H * 0.16} fill="#22150d" />
      {/* scroll, book, astrolabe, candle */}
      <g transform={`rotate(-5 ${W * 0.42} ${H * 0.695})`}>
        <rect x={W * 0.37} y={H * 0.688} width={W * 0.11} height={H * 0.018} rx={8} fill="#ead9b3" />
        <circle cx={W * 0.37} cy={H * 0.697} r={H * 0.012} fill="#c9ae7a" />
        <circle cx={W * 0.48} cy={H * 0.697} r={H * 0.012} fill="#c9ae7a" />
      </g>
      <rect x={W * 0.53} y={H * 0.67} width={W * 0.075} height={H * 0.032} rx={4} fill="#6e2a25" />
      <rect x={W * 0.535} y={H * 0.667} width={W * 0.065} height={H * 0.008} rx={3} fill="#e5d5ae" />
      <g transform={`translate(${W * 0.63} ${H * 0.665})`}>
        <circle r={H * 0.034} fill="none" stroke="#c9a250" strokeWidth={5} />
        <circle r={H * 0.021} fill="none" stroke="#c9a250" strokeWidth={3} />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="0" y1={-H * 0.036} x2="0" y2={H * 0.036} stroke="#c9a250" strokeWidth={2} transform={`rotate(${i * 22.5})`} opacity={0.7} />
        ))}
        <rect x={-H * 0.022} y="0" width={H * 0.044} height={H * 0.07} fill="#3a2717" />
      </g>
      <Glow cx={W * 0.61} cy={H * 0.64} r={H * 0.1} color={warm} opacity={0.65} id={`${idp}_candle`} />
      <rect x={W * 0.606} y={H * 0.645} width={W * 0.009} height={H * 0.052} fill="#efe0bd" />
      <ellipse cx={W * 0.6105} cy={H * 0.632 + Math.sin(progress * 14) * 2} rx={W * 0.006} ry={H * 0.017} fill="#ffd071" />
      {/* quill */}
      <path d={`M ${W * 0.56} ${H * 0.665} Q ${W * 0.58} ${H * 0.6} ${W * 0.6} ${H * 0.585}`} stroke="#e9ddc4" strokeWidth={6} fill="none" />
    </g>
  );
}

function HarborEnv({ W, H, pal, idp, vertical, progress, weather }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean; progress: number; weather?: string }) {
  const horizon = H * 0.55;
  const s = Math.min(W, H) / 1080;
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill={`url(#${idp}_sky)`} />
      {pal.isNight && <Stars W={W} H={H} count={70} seed={90} maxY={0.5} />}
      <Glow cx={W * 0.24} cy={H * 0.34} r={H * 0.32} color={pal.glow} opacity={0.5} id={`${idp}_harbor_sun`} />
      <circle cx={W * 0.24} cy={H * 0.33} r={H * 0.06} fill={pal.sun} />
      <rect x={-W * 0.2} y={horizon} width={W * 1.4} height={H * 0.7} fill={`url(#${idp}_sea)`} />
      <rect x={-W * 0.2} y={horizon - H * 0.03} width={W * 1.4} height={H * 0.07} fill={pal.haze} opacity={0.35} />
      {Array.from({ length: 7 }, (_, i) => {
        const y = horizon + H * 0.06 + i * H * 0.04;
        return <path key={i} d={`M ${-W * 0.2 + ((i * 60 + progress * 60) % 120)} ${y} q ${W * 0.04} -8 ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0 t ${W * 0.08} 0`} stroke={rgba('#100f18', 0.45)} strokeWidth={3} fill="none" />;
      })}
      {/* lighthouse */}
      <g transform={`translate(${W * 0.8} ${H * 0.78})`}>
        <polygon points={`${-W * 0.035},0 ${-W * 0.022},${-H * 0.36} ${W * 0.022},${-H * 0.36} ${W * 0.035},0`} fill="#d7c8a7" />
        <polygon points={`${-W * 0.03},${-H * 0.12} ${-W * 0.027},${-H * 0.2} ${W * 0.027},${-H * 0.2} ${W * 0.03},${-H * 0.12}`} fill="#7c2e2c" />
        <polygon points={`${-W * 0.025},${-H * 0.27} ${-W * 0.022},${-H * 0.34} ${W * 0.022},${-H * 0.34} ${W * 0.025},${-H * 0.27}`} fill="#7c2e2c" />
        <rect x={-W * 0.028} y={-H * 0.41} width={W * 0.056} height={H * 0.05} fill="#1a2433" />
        <polygon points={`${-W * 0.036},${-H * 0.41} 0,${-H * 0.47} ${W * 0.036},${-H * 0.41}`} fill="#2a3442" />
        <Glow cx={0} cy={-H * 0.385} r={H * 0.13} color={pal.warm} opacity={0.8} id={`${idp}_lhlight`} />
        <circle cx={0} cy={-H * 0.385} r={H * 0.014} fill="#ffe6b0" />
        <polygon points={`${0},${-H * 0.4} ${W * 0.42},${-H * 0.46 + Math.sin(progress * 2) * 20} ${W * 0.42},${-H * 0.3 + Math.sin(progress * 2) * 20}`} fill={rgba('#ffe0a0', 0.13)} />
      </g>
      {/* ships in harbor */}
      {[0.42, 0.6].map((u, i) => (
        <g key={i} transform={`translate(${W * u} ${horizon + H * 0.04 + i * H * 0.03}) rotate(${Math.sin(progress * 2 + i) * 1.2})`} opacity={0.95}>
          <path d={`M ${-W * 0.06} 0 Q ${-W * 0.04} ${H * 0.038} 0 ${H * 0.038} L ${W * 0.06} ${H * 0.038} Q ${W * 0.075} ${H * 0.03} ${W * 0.085} 0 Z`} fill="#0d1522" />
          {[-0.03, 0.02].map((off, j) => (
            <g key={j}>
              <line x1={W * off} y1={0} x2={W * off} y2={-H * (0.2 - i * 0.04)} stroke="#0d1522" strokeWidth={Math.max(4, 5 * s)} />
              <rect x={W * (off + 0.006)} y={-H * (0.17 - i * 0.04)} width={W * (0.05 - j * 0.015)} height={H * (0.11 - i * 0.02)} fill={shade('#d8c7a0', -0.3)} opacity={0.75} />
            </g>
          ))}
        </g>
      ))}
      {/* dock */}
      <rect x={-W * 0.2} y={H * 0.8} width={W * 1.4} height={H * 0.035} fill="#2a1c12" />
      <rect x={-W * 0.2} y={H * 0.835} width={W * 1.4} height={H * 0.03} fill="#120c09" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={W * (0.02 + i * 0.13)} y={H * 0.8} width={W * 0.018} height={H * 0.2} fill="#1b120c" />
      ))}
      {/* crates & barrels */}
      {[0.08, 0.14, 0.9].map((u, i) => (
        <g key={i}>
          <rect x={W * u} y={H * (0.74 - (i % 2) * 0.04)} width={W * 0.055} height={H * 0.065} fill="#3a2717" stroke="#64452b" strokeWidth={4} />
          <line x1={W * u} y1={H * (0.74 - (i % 2) * 0.04)} x2={W * (u + 0.055)} y2={H * (0.805 - (i % 2) * 0.04)} stroke="#64452b" strokeWidth={4} />
        </g>
      ))}
      {weather === 'rain' && (
        <g opacity={0.35}>
          {Array.from({ length: 40 }, (_, i) => {
            const x = ((i * 0.173 + progress * 0.4) % 1) * W;
            const y = ((i * 0.31 + progress * 0.9) % 1) * H;
            return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 46} stroke="#cfe0f2" strokeWidth={2} />;
          })}
        </g>
      )}
    </g>
  );
}

function ForestEnv({ W, H, pal, idp, vertical, progress }: { W: number; H: number; pal: typeof SKY.dawn; idp: string; vertical: boolean; progress: number }) {
  const rand = mulberry32(233);
  const midTrees = useMemo(() => Array.from({ length: vertical ? 8 : 12 }, () => ({ u: rand(), w: 0.022 + rand() * 0.03, lean: (rand() - 0.5) * 0.04, phase: rand() * 6 })), [vertical]);
  const backTrees = useMemo(() => Array.from({ length: vertical ? 11 : 16 }, () => ({ u: rand(), w: 0.012 + rand() * 0.02 })), [vertical]);
  return (
    <g>
      <rect x={-W * 0.2} y={-H * 0.2} width={W * 1.4} height={H * 1.4} fill={`url(#${idp}_sky)`} />
      {pal.isNight && <Stars W={W} H={H} count={60} seed={101} maxY={0.45} />}
      <Glow cx={W * 0.55} cy={H * 0.24} r={H * 0.36} color={pal.glow} opacity={0.45} id={`${idp}_moon`} />
      <circle cx={W * 0.55} cy={H * 0.22} r={H * 0.06} fill={pal.sun} opacity={0.88} />
      {/* light shafts */}
      {[0.42, 0.55, 0.66].map((u, i) => (
        <polygon key={i} points={`${W * u},${H * 0.1} ${W * (u + 0.05)},${H * 0.1} ${W * (u - 0.1)},${H * 0.95} ${W * (u - 0.28)},${H * 0.95}`} fill={rgba(pal.warm, 0.075)} />
      ))}
      {/* distant tree line */}
      {backTrees.map((t, i) => (
        <rect key={i} x={W * t.u} y={H * 0.25} width={W * t.w} height={H * 0.65} fill={rgba(pal.landFar, 0.55)} />
      ))}
      {/* mist band */}
      <ellipse cx={W * 0.5} cy={H * 0.62} rx={W * 0.7} ry={H * 0.1} fill={rgba(pal.haze, 0.35)} />
      {/* mid trees */}
      {midTrees.map((t, i) => {
        const x = W * t.u;
        const sway = Math.sin(progress * 2.2 + t.phase) * W * 0.004;
        return (
          <g key={i}>
            <path d={`M ${x} ${H * 1.02} L ${x + W * t.lean} ${H * 0.5} L ${x + W * (t.lean + 0.01)} ${H * 0.36} L ${x + W * (t.lean + 0.04)} ${H * 0.3} L ${x + W * (t.lean + 0.03)} ${H * 0.38} L ${x + W * (t.w + sway)} ${H * 0.48} L ${x + W * t.w} ${H * 1.02} Z`} fill={shade(pal.landNear, -0.1)} />
            <path d={`M ${x + W * t.w * 0.5} ${H * 0.58} Q ${x + W * (t.lean + 0.08)} ${H * 0.48} ${x + W * (t.lean + 0.13)} ${H * 0.42}`} stroke={shade(pal.landNear, -0.05)} strokeWidth={W * 0.012} fill="none" strokeLinecap="round" />
            <path d={`M ${x + W * t.w * 0.4} ${H * 0.7} Q ${x - W * 0.04} ${H * 0.6} ${x - W * 0.07} ${H * 0.52}`} stroke={shade(pal.landNear, -0.05)} strokeWidth={W * 0.01} fill="none" strokeLinecap="round" />
          </g>
        );
      })}
      {/* ground */}
      <path d={`M ${-W * 0.2} ${H * 0.82} Q ${W * 0.3} ${H * 0.78} ${W * 0.55} ${H * 0.84} T ${W * 1.2} ${H * 0.8} L ${W * 1.2} ${H * 1.2} L ${-W * 0.2} ${H * 1.2} Z`} fill={pal.foreground} />
      {/* foreground trunks */}
      {[0.03, 0.95].map((u, i) => (
        <g key={i}>
          <path d={`M ${W * (u - 0.035)} ${H} Q ${W * (u - 0.01)} ${H * 0.6} ${W * (u + 0.005)} ${H * 0.05} L ${W * (u + 0.06)} ${H * 0.02} Q ${W * (u + 0.03)} ${H * 0.6} ${W * (u + 0.085)} ${H} Z`} fill="#03070d" />
          <path d={`M ${W * (u + 0.01)} ${H * 0.34} Q ${W * (u + (i ? -0.1 : 0.1))} ${H * 0.26} ${W * (u + (i ? -0.14 : 0.14))} ${H * 0.2} M ${W * (u + 0.01)} ${H * 0.34} L ${W * (u + (i ? -0.1 : 0.1))} ${H * 0.26} L ${W * (u + (i ? -0.14 : 0.14))} ${H * 0.2} L ${W * (u + (i ? -0.11 : 0.11))} ${H * 0.3} Z`} stroke="#03070d" strokeWidth={W * 0.018} fill="#03070d" strokeLinejoin="round" />
        </g>
      ))}
      {/* ferns silhouette */}
      <path d={`M ${W * 0.14} ${H} Q ${W * 0.16} ${H * 0.84} ${W * 0.08} ${H * 0.78} M ${W * 0.15} ${H} Q ${W * 0.19} ${H * 0.82} ${W * 0.26} ${H * 0.8} M ${W * 0.82} ${H} Q ${W * 0.8} ${H * 0.85} ${W * 0.72} ${H * 0.81} M ${W * 0.83} ${H} Q ${W * 0.87} ${H * 0.82} ${W * 0.95} ${H * 0.79}`} stroke="#03070d" strokeWidth={W * 0.012} fill="none" strokeLinecap="round" />
    </g>
  );
}

export const Environment: React.FC<EnvProps> = ({ environment, timeOfDay, camera, progress, width: W, height: H, weather, enabled }) => {
  const pal = SKY[timeOfDay];
  const idp = `env_${environment}_${timeOfDay}`;
  const cam = cameraState(camera, progress);
  const vertical = H > W;
  const content = useMemo(() => {
    if (!enabled) return null;
    switch (environment) {
      case 'library':
        return <LibraryEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} weather={weather} />;
      case 'sea':
        return <SeaEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} progress={progress} weather={weather} />;
      case 'desert':
        return <DesertEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} progress={progress} />;
      case 'temple':
        return <TempleEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} />;
      case 'city':
        return <CityEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} progress={progress} />;
      case 'catacomb':
        return <CatacombEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} />;
      case 'study':
        return <StudyEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} progress={progress} />;
      case 'harbor':
        return <HarborEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} progress={progress} weather={weather} />;
      case 'forest':
      default:
        return <ForestEnv W={W} H={H} pal={pal} idp={idp} vertical={vertical} progress={progress} />;
    }
  }, [enabled, environment, pal, idp, W, H, vertical, progress, weather]);

  // Split the environment into layers by DOM is complex; instead use one SVG with
  // three parallax-scaled copies of depth gradients handled in the component.
  // Each environment already contains depth via layered silhouettes.
  void cam;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#040812' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id={`${idp}_sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.top} />
            <stop offset="62%" stopColor={shade(pal.top, 0.12)} />
            <stop offset="100%" stopColor={pal.bottom} />
          </linearGradient>
          <linearGradient id={`${idp}_sea`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={shade(pal.bottom, -0.35)} />
            <stop offset="30%" stopColor={shade(pal.top, -0.2)} />
            <stop offset="100%" stopColor={pal.foreground} />
          </linearGradient>
          <linearGradient id={`${idp}_reflection`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.sun} stopOpacity="0.7" />
            <stop offset="100%" stopColor={pal.sun} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${idp}_wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#18263a" />
            <stop offset="100%" stopColor="#0b1320" />
          </linearGradient>
          <linearGradient id={`${idp}_floor`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d2a3c" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#05090f" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id={`${idp}_col`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3f3b32" />
            <stop offset="35%" stopColor="#7b7362" />
            <stop offset="70%" stopColor="#524c40" />
            <stop offset="100%" stopColor="#2a2722" />
          </linearGradient>
          <linearGradient id={`${idp}_stone`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#121b28" />
            <stop offset="100%" stopColor="#05080e" />
          </linearGradient>
          <linearGradient id={`${idp}_studywall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2b1f15" />
            <stop offset="100%" stopColor="#100b08" />
          </linearGradient>
        </defs>
        <g transform={layerTransform(cam, 0.55, W, H)}>{content}</g>
      </svg>
      {/* A subtle foreground parallax veil gives extra depth. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(3,7,14,0.18) 0%, transparent 28%, transparent 58%, rgba(3,7,14,0.55) 100%)',
          transform: `translate(${cam.x * 0.25}px, ${cam.y * 0.25}px) scale(${clampNum(1 + (cam.scale - 1) * 0.35, 1, 1.3)})`,
        }}
      />
    </div>
  );
};
