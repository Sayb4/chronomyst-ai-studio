import React, { useMemo } from 'react';
import { geoGraticule10, geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import landTopo from 'world-atlas/land-110m.json';
import type { MapConfig, MapRegionId } from '../../shared/types';
import { clampNum, rgba, stagger, tween } from './helpers';

/** Natural Earth 1:110m land (public domain) via world-atlas. */
const LAND = feature(landTopo as never, (landTopo as unknown as { objects: { land: never } }).objects.land) as never;

const REGION_BOUNDS: Record<MapRegionId, [[number, number], [number, number]]> = {
  mediterranean: [[-12, 22], [42, 48]],
  egypt: [[24, 20], [38, 34]],
  'north-atlantic': [[-85, 15], [-4, 58]],
  'british-isles': [[-12, 48], [4, 61]],
  europe: [[-12, 35], [46, 62]],
  'near-east': [[24, 12], [64, 45]],
  americas: [[-102, 22], [-2, 58]],
  world: [[-168, -54], [178, 76]],
};

function boundsPolygon(b: [[number, number], [number, number]]) {
  const [[w, s], [e, n]] = b;
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] },
  };
}

export interface HistoricalMapProps {
  config: MapConfig;
  progress: number; // 0..1 over the scene
  time: number; // local seconds
  accent?: string;
  /** Whether to show place labels inside the SVG map. */
  showLabels?: boolean;
}

export const HistoricalMap: React.FC<HistoricalMapProps> = ({ config, progress, time, accent = '#d6a64a', showLabels = true }) => {
  const W = 1000;
  const H = 760;
  const { landPath, graticulePath, projected, routeData } = useMemo(() => {
    const region = config.region in REGION_BOUNDS ? config.region : 'world';
    const b = REGION_BOUNDS[region];
    const isWorld = region === 'world';
    const padX = W * 0.05;
    const padY = H * 0.06;
    let projection = geoMercator();
    if (isWorld) {
      // Fit the full globe band with a stable scale and center.
      projection = geoMercator().scale(W / (2 * Math.PI) * 0.965).translate([W / 2, H * 0.58]);
    } else {
      projection = geoMercator().fitExtent([[padX, padY], [W - padX, H - padY]], boundsPolygon(b) as never);
    }
    const pathGen = geoPath(projection);
    const land = pathGen(LAND as never) || '';
    const grat = pathGen(geoGraticule10() as never) || '';
    const projectPoint = (lat: number, lng: number): [number, number] | null => {
      const p = projection([lng, lat]);
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
      return [clampNum(p[0], 8, W - 8), clampNum(p[1], 8, H - 8)];
    };
    const markers = config.markers
      .map((m) => ({ ...m, pos: projectPoint(m.lat, m.lng) }))
      .filter((m): m is typeof m & { pos: [number, number] } => m.pos !== null);
    const routes = config.routes.map((r) => {
      const pts = r.points.map(([lat, lng]) => projectPoint(lat, lng)).filter((p): p is [number, number] => Boolean(p));
      if (pts.length < 2) return { ...r, d: '', markerPts: pts, length: 0 };
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      return { ...r, d, markerPts: pts, length: 0 };
    });
    return { landPath: land, graticulePath: grat, projected: markers, routeData: routes };
  }, [config]);

  // Measure route paths in a detached SVG path so the moving marker and draw-on animation are pure functions of time.
  const measured = useMemo(() => {
    return routeData.map((r) => {
      if (!r.d || typeof document === 'undefined') return { ...r, totalLen: 0 };
      try {
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        el.setAttribute('d', r.d);
        const totalLen = el.getTotalLength();
        return { ...r, totalLen: Number.isFinite(totalLen) && totalLen > 0 ? totalLen : 0 };
      } catch {
        return { ...r, totalLen: 0 };
      }
    });
  }, [routeData]);

  const pointAt = (d: string, len: number, at: number): [number, number] | null => {
    if (!d || typeof document === 'undefined' || len <= 0) return null;
    try {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      el.setAttribute('d', d);
      const p = el.getPointAtLength(clampNum(at, 0, len));
      return [p.x, p.y];
    } catch {
      return null;
    }
  };

  const drawProgress = (i: number, total: number) => {
    // Routes draw in sequence over the first ~70% of the scene, then hold complete.
    const span = 0.66;
    const overlap = 0.7;
    const step = total > 1 ? (span * overlap) / total : 0;
    const start = total > 1 ? i * step : 0.08;
    const dur = total > 1 ? Math.max(0.2, span - ((total - 1) * span * overlap) / total) : span;
    return tween((progress - start) / dur, 0, 1, 'power1.inOut');
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '100%', display: 'block' }} preserveAspectRatio="xMidYMid meet" role="img" aria-label={config.title || 'Animated historical map'}>
      <defs>
        <linearGradient id="map_ocean" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0b1c31" />
          <stop offset="55%" stopColor="#0e2740" />
          <stop offset="100%" stopColor="#081726" />
        </linearGradient>
        <linearGradient id="map_land" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cdb98f" />
          <stop offset="100%" stopColor="#a8946b" />
        </linearGradient>
        <radialGradient id="map_vignette" cx="50%" cy="50%" r="72%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#02060d" stopOpacity="0.62" />
        </radialGradient>
        <clipPath id="map_clip">
          <rect x="0" y="0" width={W} height={H} rx="6" />
        </clipPath>
      </defs>
      <g clipPath="url(#map_clip)">
        <rect width={W} height={H} fill="url(#map_ocean)" />
        {/* subtle latitude tint bands */}
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x="0" y={(H / 7) * i} width={W} height={H / 14} fill="#cfe0f0" opacity={i % 2 ? 0.018 : 0} />
        ))}
        <path d={graticulePath} fill="none" stroke={rgba(accent, 0.22)} strokeWidth={1.1} strokeDasharray="2 6" />
        {/* land shadow + land */}
        <g transform="translate(5 7)" opacity="0.35">
          <path d={landPath} fill="#020711" stroke="none" />
        </g>
        <path d={landPath} fill="url(#map_land)" stroke="#6e5f44" strokeWidth={1.6} strokeLinejoin="round" />
        {/* faint inner coast highlight */}
        <path d={landPath} fill="none" stroke={rgba('#fff2d0', 0.35)} strokeWidth={0.8} />
        {/* routes */}
        {measured.map((r, i) => {
          if (!r.d || !r.totalLen) return null;
          try {
            const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            el.setAttribute('d', r.d);
            const totalLen = el.getTotalLength();
            const p = drawProgress(i, measured.length);
            const shown = r.totalLen * p;
            const tip = pointAt(r.d, r.totalLen, shown);
            const color = r.color || accent;
            const active = progress < 0.92;
            return (
              <g key={`route-${i}`}>
                <path d={r.d} fill="none" stroke={rgba('#03080f', 0.55)} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
                <path d={r.d} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round" opacity={0.13} strokeDasharray={`${shown} ${r.totalLen}`} />
                <path d={r.d} fill="none" stroke={color} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${shown} ${r.totalLen}`} />
                <path d={r.d} fill="none" stroke="#fff3cf" strokeWidth={1.2} strokeLinecap="round" strokeDashoffset={-time * 26} opacity={0.55} />
                {tip && p > 0.005 && (
                  <g>
                    <circle cx={tip[0]} cy={tip[1]} r={active ? 18 + Math.sin(time * 5 + i) * 4 : 14} fill={rgba(color, 0.2)} />
                    <circle cx={tip[0]} cy={tip[1]} r={7} fill="#fff1c8" stroke={color} strokeWidth={3} />
                  </g>
                )}
              </g>
            );
          } catch(e) {
            return null;
          }
        })}
        {/* markers */}
        {projected.map((m, i) => {
          const p = stagger(clampNum((progress - 0.04) / 0.72, 0, 1), i, Math.max(1, projected.length), 0.8, 0.7);
          if (p <= 0.01) return null;
          const [x, y] = m.pos;
          const isKey = m.kind === 'origin' || m.kind === 'event' || m.kind === 'destination';
          const color = m.kind === 'destination' ? '#e0b45f' : m.kind === 'clue' ? '#c98c5a' : accent;
          const labelLeft = x > W * 0.62;
          const text = m.label.length > 26 ? `${m.label.slice(0, 25)}…` : m.label;
          const bw = text.length * 11.5 + 26;
          const bx = labelLeft ? x - 20 - bw : x + 20;
          const by = y - 52;
          const pulse = 1 + Math.sin(time * 3.4 + i * 1.3) * 0.25;
          return (
            <g key={m.id} opacity={p} transform={`translate(${x} ${y}) scale(${tween(p, 0.5, 1, 'back.out(1.8)')}) translate(${-x} ${-y})`}>
              <circle cx={x} cy={y} r={(isKey ? 27 : 20) * pulse} fill={rgba(color, 0.16)} />
              <circle cx={x} cy={y} r={isKey ? 17 : 13} fill={rgba(color, 0.24)} stroke={rgba(color, 0.7)} strokeWidth={1.6} />
              <circle cx={x} cy={y} r={isKey ? 8 : 6} fill={color} stroke="#0a1422" strokeWidth={2.5} />
              {isKey && <circle cx={x} cy={y} r={3} fill="#fff3d2" />}
              {showLabels && (
                <g>
                  <line x1={labelLeft ? x - 17 : x + 17} y1={y - 6} x2={labelLeft ? bx + bw : bx} y2={by + 32} stroke={rgba(color, 0.65)} strokeWidth={1.6} />
                  <rect x={bx} y={by} width={bw} height={36} rx={8} fill="rgba(5,12,24,0.9)" stroke={rgba(color, 0.55)} strokeWidth={1.4} />
                  <text x={bx + bw / 2} y={by + 24} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight={600} fontSize={17.5} fill="#f4ead6" letterSpacing="0.02em">
                    {text}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        <rect width={W} height={H} fill="url(#map_vignette)" />
        {/* compass rose */}
        <g transform="translate(78 664)" opacity={0.85}>
          <circle r={42} fill="rgba(5,12,24,0.55)" stroke={rgba(accent, 0.6)} strokeWidth={1.6} />
          <circle r={31} fill="none" stroke={rgba(accent, 0.35)} strokeWidth={1} />
          <path d="M 0 -31 L 8 0 L 0 31 L -8 0 Z" fill={rgba(accent, 0.75)} />
          <path d="M -25 0 L 0 -7 L 25 0 L 0 7 Z" fill="rgba(5,12,24,0.8)" stroke={rgba(accent, 0.8)} strokeWidth={1.4} />
          <text x={0} y={-48} textAnchor="middle" fontFamily="Cinzel, serif" fontSize={17} fill={accent} fontWeight={700}>N</text>
        </g>
      </g>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="6" fill="none" stroke={rgba(accent, 0.45)} strokeWidth={2} />
    </svg>
  );
};
