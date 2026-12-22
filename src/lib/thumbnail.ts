import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CharacterDesign, Expression } from '../../shared/types';
import { CharacterRig } from '../remotion/Characters';

export type ThumbLayout = 'cinematic' | 'map' | 'portrait';

interface ThumbOptions {
  title: string;
  kicker: string;
  layout: ThumbLayout;
  accent: string;
  character?: CharacterDesign;
  width: number;
  height: number;
}

const DISPLAY = "Cinzel, Georgia, 'Times New Roman', serif";
const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
const SANS = "Inter, 'Segoe UI', Arial, sans-serif";

function hexRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [214, 166, 74];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex: string, a: number): string {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function mix(hex: string, target: number, amount: number): string {
  const [r, g, b] = hexRgb(hex);
  const f = (c: number) => Math.round(c + (target - c) * amount);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitTitle(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number, startSize: number): { size: number; lines: string[] } {
  const clean = text.trim() || 'Untitled Mystery';
  for (let size = startSize; size >= 46; size -= 4) {
    ctx.font = `700 ${size}px ${DISPLAY}`;
    const lines = wrapLines(ctx, clean, maxWidth);
    if (lines.length <= maxLines) return { size, lines };
  }
  ctx.font = `700 46px ${DISPLAY}`;
  const lines = wrapLines(ctx, clean, maxWidth);
  const kept = lines.slice(0, maxLines);
  if (lines.length > maxLines) kept[kept.length - 1] = `${kept[kept.length - 1].replace(/[,.;:\s]+$/, '')}…`;
  return { size: 46, lines: kept };
}

function drawTracking(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, tracking: number, align: 'left' | 'center' | 'right' = 'left') {
  const chars = Array.from(text.toUpperCase());
  let total = 0;
  for (const ch of chars) total += ctx.measureText(ch).width + tracking;
  total -= tracking;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + tracking;
  }
  return total;
}

function drawBackground(ctx: CanvasRenderingContext2D, W: number, H: number, accent: string, vertical: boolean) {
  const g = ctx.createLinearGradient(0, 0, W * 0.25, H);
  g.addColorStop(0, '#0c2038');
  g.addColorStop(0.45, '#071426');
  g.addColorStop(1, '#030811');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * (vertical ? 0.55 : 0.74), H * (vertical ? 0.62 : 0.42), 0, W * (vertical ? 0.55 : 0.74), H * (vertical ? 0.62 : 0.42), Math.max(W, H) * 0.62);
  glow.addColorStop(0, rgba(accent, 0.26));
  glow.addColorStop(0.42, 'rgba(34,76,124,0.16)');
  glow.addColorStop(1, 'rgba(3,8,17,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // deterministic stars / dust
  let seed = 1831;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 150; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = rnd() * (vertical ? 2.6 : 2.2) + 0.5;
    ctx.fillStyle = `rgba(244,232,208,${0.05 + rnd() * 0.2})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // fine horizon haze
  const haze = ctx.createLinearGradient(0, H * 0.55, 0, H);
  haze.addColorStop(0, 'rgba(16,40,68,0)');
  haze.addColorStop(1, 'rgba(6,16,30,0.85)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
}

function drawAstrolabe(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, accent: string, alpha = 0.8) {
  ctx.save();
  ctx.translate(cx, cy);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.25);
  halo.addColorStop(0, rgba(accent, 0.2 * alpha));
  halo.addColorStop(0.6, rgba(accent, 0.05 * alpha));
  halo.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  const rings = [1, 0.88, 0.76, 0.6, 0.4];
  rings.forEach((k, i) => {
    ctx.beginPath();
    ctx.arc(0, 0, r * k, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(accent, alpha * (i === 0 ? 0.7 : 0.42 - i * 0.04));
    ctx.lineWidth = i === 0 ? Math.max(2, r * 0.006) : Math.max(1.2, r * 0.003);
    if (i === 2) ctx.setLineDash([r * 0.014, r * 0.03]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  for (let i = 0; i < 48; i++) {
    const a = (i * 7.5 * Math.PI) / 180;
    const long = i % 4 === 0;
    const r1 = r * (long ? 0.85 : 0.92);
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    ctx.strokeStyle = rgba(accent, alpha * (long ? 0.62 : 0.36));
    ctx.lineWidth = Math.max(1.2, r * (long ? 0.006 : 0.003));
    ctx.stroke();
  }
  // compass star
  const star = (k: number, color: string, fill: string, rot = 0) => {
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -r * k);
    ctx.lineTo(r * k * 0.17, -r * k * 0.17);
    ctx.lineTo(r * k, 0);
    ctx.lineTo(r * k * 0.17, r * k * 0.17);
    ctx.lineTo(0, r * k);
    ctx.lineTo(-r * k * 0.17, r * k * 0.17);
    ctx.lineTo(-r * k, 0);
    ctx.lineTo(-r * k * 0.17, -r * k * 0.17);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.6, r * 0.005);
    ctx.stroke();
    ctx.restore();
  };
  star(0.82, rgba(accent, alpha * 0.75), rgba(accent, alpha * 0.08));
  star(0.56, rgba(accent, alpha * 0.6), rgba(accent, alpha * 0.1), Math.PI / 4);
  // center medallion
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6,15,28,0.8)';
  ctx.fill();
  ctx.strokeStyle = rgba(accent, alpha * 0.8);
  ctx.lineWidth = Math.max(2, r * 0.007);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.06, 0, Math.PI * 2);
  ctx.fillStyle = mix(accent, 255, 0.35);
  ctx.fill();
  ctx.strokeStyle = rgba(accent, alpha * 0.85);
  ctx.lineWidth = Math.max(2, r * 0.008);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.14, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -r * 0.14);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r * 0.09, r * 0.07);
  ctx.stroke();
  ctx.restore();
}

function drawColumn(ctx: CanvasRenderingContext2D, x: number, baseY: number, h: number, w: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x - w * 0.12, baseY - h, w * 1.24, h * 0.07);
  ctx.fillRect(x, baseY - h * 0.94, w, h * 0.8);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 1; i < 4; i++) ctx.fillRect(x + (w * i) / 4 - w * 0.025, baseY - h * 0.93, w * 0.05, h * 0.78);
  ctx.fillStyle = color;
  ctx.fillRect(x - w * 0.1, baseY - h * 0.16, w * 1.2, h * 0.05);
  ctx.fillRect(x - w * 0.16, baseY - h * 0.12, w * 1.32, h * 0.12);
  ctx.restore();
}

function drawMapMotif(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, accent: string) {
  ctx.save();
  rr(ctx, x, y, w, h, 28);
  ctx.clip();
  const ocean = ctx.createLinearGradient(x, y, x + w, y + h);
  ocean.addColorStop(0, '#0e2944');
  ocean.addColorStop(0.55, '#113450');
  ocean.addColorStop(1, '#071a2e');
  ctx.fillStyle = ocean;
  ctx.fillRect(x, y, w, h);

  const X = (u: number) => x + u * w;
  const Y = (v: number) => y + v * h;

  // graticule
  ctx.strokeStyle = rgba(accent, 0.14);
  ctx.lineWidth = Math.max(1.2, w * 0.0018);
  for (let i = 1; i < 9; i++) {
    const gx = X(i / 9);
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.quadraticCurveTo(gx + (i - 4.5) * w * 0.016, y + h / 2, gx, y + h);
    ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    const gy = Y(j / 6);
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.quadraticCurveTo(x + w / 2, gy - (3 - j) * h * 0.03, x + w, gy);
    ctx.stroke();
  }

  const land = (build: () => void, light = false) => {
    ctx.beginPath();
    build();
    ctx.closePath();
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    if (light) {
      g.addColorStop(0, '#e6d5ae');
      g.addColorStop(1, '#c2ab7e');
    } else {
      g.addColorStop(0, '#d9c69c');
      g.addColorStop(1, '#ab956b');
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = w * 0.03;
    ctx.shadowOffsetX = w * 0.008;
    ctx.shadowOffsetY = w * 0.012;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#7a6443';
    ctx.lineWidth = Math.max(2, w * 0.004);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,214,0.4)';
    ctx.lineWidth = Math.max(1, w * 0.0016);
    ctx.stroke();
  };

  // large eastern landmass
  land(() => {
    ctx.moveTo(X(0.55), Y(0.16));
    ctx.bezierCurveTo(X(0.66), Y(0.08), X(0.82), Y(0.12), X(0.9), Y(0.22));
    ctx.bezierCurveTo(X(0.98), Y(0.34), X(0.88), Y(0.44), X(0.87), Y(0.55));
    ctx.bezierCurveTo(X(0.86), Y(0.68), X(0.74), Y(0.72), X(0.7), Y(0.6));
    ctx.bezierCurveTo(X(0.66), Y(0.5), X(0.55), Y(0.45), X(0.5), Y(0.34));
    ctx.bezierCurveTo(X(0.46), Y(0.25), X(0.48), Y(0.2), X(0.55), Y(0.16));
  });
  // western peninsula / islands
  land(() => {
    ctx.moveTo(X(0.08), Y(0.34));
    ctx.bezierCurveTo(X(0.14), Y(0.2), X(0.3), Y(0.18), X(0.36), Y(0.28));
    ctx.bezierCurveTo(X(0.42), Y(0.38), X(0.32), Y(0.42), X(0.3), Y(0.52));
    ctx.bezierCurveTo(X(0.26), Y(0.6), X(0.16), Y(0.58), X(0.12), Y(0.48));
    ctx.bezierCurveTo(X(0.08), Y(0.42), X(0.06), Y(0.38), X(0.08), Y(0.34));
  });
  // northern island
  land(() => {
    ctx.moveTo(X(0.22), Y(0.76));
    ctx.bezierCurveTo(X(0.28), Y(0.66), X(0.44), Y(0.68), X(0.48), Y(0.78));
    ctx.bezierCurveTo(X(0.52), Y(0.88), X(0.4), Y(0.94), X(0.32), Y(0.9));
    ctx.bezierCurveTo(X(0.24), Y(0.86), X(0.2), Y(0.82), X(0.22), Y(0.76));
  }, true);
  // small southern isle
  land(() => {
    ctx.moveTo(X(0.62), Y(0.8));
    ctx.bezierCurveTo(X(0.68), Y(0.74), X(0.78), Y(0.78), X(0.78), Y(0.86));
    ctx.bezierCurveTo(X(0.78), Y(0.93), X(0.66), Y(0.94), X(0.62), Y(0.8));
  });

  // roads / terrain hints
  ctx.strokeStyle = 'rgba(96,74,42,0.32)';
  ctx.lineWidth = Math.max(1.4, w * 0.002);
  ctx.beginPath();
  ctx.moveTo(X(0.62), Y(0.24));
  ctx.quadraticCurveTo(X(0.74), Y(0.3), X(0.68), Y(0.46));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(X(0.2), Y(0.34));
  ctx.quadraticCurveTo(X(0.26), Y(0.42), X(0.17), Y(0.5));
  ctx.stroke();

  // route
  const p0 = [X(0.17), Y(0.62)];
  const p1 = [X(0.47), Y(0.52)];
  const p2 = [X(0.66), Y(0.64)];
  const p3 = [X(0.82), Y(0.38)];
  const routePoints: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const mt = 1 - t;
    const rx = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
    const ry = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
    routePoints.push([rx, ry]);
  }
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(routePoints[0][0], routePoints[0][1]);
    for (let i = 1; i < routePoints.length; i++) ctx.lineTo(routePoints[i][0], routePoints[i][1]);
  };
  trace();
  ctx.strokeStyle = 'rgba(3,8,15,0.55)';
  ctx.lineWidth = w * 0.022;
  ctx.lineCap = 'round';
  ctx.stroke();
  trace();
  ctx.strokeStyle = rgba(accent, 0.25);
  ctx.lineWidth = w * 0.02;
  ctx.stroke();
  trace();
  ctx.strokeStyle = mix(accent, 255, 0.18);
  ctx.lineWidth = w * 0.008;
  ctx.setLineDash([w * 0.016, w * 0.024]);
  ctx.stroke();
  ctx.setLineDash([]);

  const marker = (mx: number, my: number, key = false) => {
    const r = w * (key ? 0.026 : 0.02);
    const halo = ctx.createRadialGradient(mx, my, 0, mx, my, r * 3);
    halo.addColorStop(0, rgba(accent, 0.45));
    halo.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, r * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fillStyle = '#06121f';
    ctx.fill();
    ctx.lineWidth = w * 0.007;
    ctx.strokeStyle = mix(accent, 255, 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx, my, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#fff2cf';
    ctx.fill();
  };
  marker(p0[0], p0[1], true);
  marker(p3[0], p3[1], true);
  marker(routePoints[20][0], routePoints[20][1]);

  // compass rose
  const cx = X(0.88);
  const cy = Y(0.83);
  const cr = w * 0.062;
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(5,12,24,0.68)';
  ctx.fill();
  ctx.strokeStyle = rgba(accent, 0.75);
  ctx.lineWidth = Math.max(2, w * 0.004);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, cr * 0.74, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(accent, 0.4);
  ctx.lineWidth = Math.max(1.2, w * 0.002);
  ctx.stroke();
  ctx.fillStyle = rgba(accent, 0.9);
  ctx.beginPath();
  ctx.moveTo(cx, cy - cr * 0.78);
  ctx.lineTo(cx + cr * 0.2, cy);
  ctx.lineTo(cx, cy + cr * 0.78);
  ctx.lineTo(cx - cr * 0.2, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(5,12,24,0.9)';
  ctx.beginPath();
  ctx.moveTo(cx - cr * 0.66, cy);
  ctx.lineTo(cx, cy - cr * 0.18);
  ctx.lineTo(cx + cr * 0.66, cy);
  ctx.lineTo(cx, cy + cr * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(accent, 0.8);
  ctx.lineWidth = Math.max(1.4, w * 0.0024);
  ctx.stroke();
  ctx.fillStyle = mix(accent, 255, 0.2);
  ctx.font = `700 ${Math.round(w * 0.036)}px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - cr * 1.14);

  // vignette inside map
  const v = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(2,6,13,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // frame
  ctx.save();
  rr(ctx, x, y, w, h, 28);
  ctx.strokeStyle = rgba(accent, 0.6);
  ctx.lineWidth = Math.max(3, w * 0.006);
  ctx.stroke();
  ctx.restore();
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadCharacterImage(c: CharacterDesign): Promise<HTMLImageElement | null> {
  const key = [c.id, c.seed, c.skinTone, c.hairColor, c.hairStyle, c.outfit, c.outfitColor, c.trimColor, c.accessory, c.beard].join('|');
  const cached = imageCache.get(key);
  if (cached) return cached;
  const promise = (async () => {
    try {
      const expression: Expression = 'stern';
      const svg = renderToStaticMarkup(
        React.createElement(CharacterRig, {
          character: c,
          pose: 'stand',
          expression,
          time: 0.8,
          facing: 'center',
          animate: false,
          style: { width: 760, height: 1600 },
        }),
      );
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await img.decode();
      return img;
    } catch {
      return null;
    }
  })();
  imageCache.set(key, promise);
  return promise;
}

function drawCharacter(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, cx: number, bottomY: number, height: number) {
  if (!img) return;
  const width = height * (760 / 1600);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = height * 0.035;
  ctx.shadowOffsetY = height * 0.02;
  ctx.drawImage(img, cx - width / 2, bottomY - height, width, height);
  ctx.restore();
}

function drawCharacterHalo(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, accent: string) {
  const halo = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  halo.addColorStop(0, rgba(accent, 0.38));
  halo.addColorStop(0.5, rgba(accent, 0.14));
  halo.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(accent, 0.5);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = rgba(accent, 0.26);
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 14]);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawVignette(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const v = ctx.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(1,4,10,0.62)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const bottom = ctx.createLinearGradient(0, H * 0.7, 0, H);
  bottom.addColorStop(0, 'rgba(2,6,13,0)');
  bottom.addColorStop(1, 'rgba(2,6,13,0.58)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H * 0.7, W, H * 0.3);
}

function drawBrand(ctx: CanvasRenderingContext2D, x: number, y: number, align: 'left' | 'center', accent: string, size: number) {
  ctx.save();
  ctx.fillStyle = '#f2e7d0';
  ctx.textBaseline = 'middle';
  const text = 'CHRONOMYST';
  ctx.font = `700 ${size}px ${DISPLAY}`;
  const tracking = size * 0.24;
  let total = 0;
  for (const ch of Array.from(text)) total += ctx.measureText(ch).width + tracking;
  total -= tracking;
  const startX = align === 'center' ? x - total / 2 : x;
  drawTracking(ctx, text, startX, y, tracking, 'left');
  // mark
  const markX = align === 'center' ? startX - size * 1.25 : x + total + size * 0.8;
  const r = size * 0.58;
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(2, size * 0.075);
  ctx.beginPath();
  ctx.arc(markX, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = rgba(accent, 0.28);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r * 0.86 : r * 0.34;
    const px = markX + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(markX, y, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  // accent rule
  const lineY = y + size * 1.5;
  const grad = ctx.createLinearGradient(align === 'center' ? x - 120 : x, lineY, align === 'center' ? x + 120 : x + total, lineY);
  grad.addColorStop(0, accent);
  grad.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(align === 'center' ? x - 140 : x, lineY, align === 'center' ? 280 : total, Math.max(2, size * 0.06));
  ctx.restore();
}

function drawTitleBlock(
  ctx: CanvasRenderingContext2D,
  options: { x: number; y: number; maxWidth: number; maxLines: number; startSize: number; lineHeight: number; align: 'left' | 'center'; kickerSize: number; kickerTracking: number; accent: string; title: string; kicker: string; taglineY?: number; tagline: string },
) {
  const { x, y, maxWidth, maxLines, startSize, lineHeight, align, kickerSize, kickerTracking, accent, title, kicker, tagline, taglineY } = options;
  ctx.save();
  ctx.textBaseline = 'middle';
  // kicker
  const kickY = y - kickerSize * 1.5;
  if (kicker.trim()) {
    ctx.font = `700 ${kickerSize}px ${SANS}`;
    ctx.fillStyle = mix(accent, 255, 0.24);
    const alignX = align === 'center' ? x + maxWidth / 2 : x;
    const tracked = kicker.trim().toUpperCase();
    // shrink tracking if too wide
    let kTracking = kickerTracking;
    let width = 0;
    for (let tries = 0; tries < 6; tries++) {
      width = 0;
      for (const ch of Array.from(tracked)) width += ctx.measureText(ch).width + kTracking;
      if (width - kTracking <= maxWidth) break;
      kTracking *= 0.8;
    }
    drawTracking(ctx, tracked, alignX, kickY, kTracking, align);
    // small accent bar before kicker (left-aligned layouts)
    if (align === 'left') {
      ctx.fillStyle = accent;
      ctx.fillRect(x, kickY - kickerSize * 1.8, Math.min(86, maxWidth * 0.12), Math.max(4, kickerSize * 0.16));
    }
  }
  // title
  const fitted = fitTitle(ctx, title, maxWidth, maxLines, startSize);
  ctx.font = `700 ${fitted.size}px ${DISPLAY}`;
  ctx.textBaseline = 'middle';
  const lh = fitted.size * lineHeight;
  fitted.lines.forEach((line, i) => {
    const ly = y + i * lh;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = fitted.size * 0.22;
    ctx.shadowOffsetY = fitted.size * 0.06;
    const textWidth = ctx.measureText(line).width;
    const lx = align === 'center' ? x + maxWidth / 2 : x;
    // warm gradient fill
    const tg = ctx.createLinearGradient(0, ly - fitted.size * 0.5, 0, ly + fitted.size * 0.5);
    tg.addColorStop(0, '#fdf6e6');
    tg.addColorStop(0.55, '#f2e7d0');
    tg.addColorStop(1, mix(accent, 255, 0.55));
    ctx.fillStyle = tg;
    ctx.textAlign = align === 'center' ? 'center' : 'left';
    ctx.fillText(line, lx, ly);
    ctx.restore();
    if (i === fitted.lines.length - 1) {
      const ruleW = align === 'center' ? Math.min(260, maxWidth * 0.36) : Math.min(240, maxWidth * 0.34);
      const ruleX = align === 'center' ? x + maxWidth / 2 - ruleW / 2 : x;
      const ruleY = ly + fitted.size * 0.66;
      const rg = ctx.createLinearGradient(ruleX, ruleY, ruleX + ruleW, ruleY);
      rg.addColorStop(0, accent);
      rg.addColorStop(1, rgba(accent, 0));
      if (align === 'center') {
        rg.addColorStop(0, rgba(accent, 0));
        rg.addColorStop(0.5, accent);
        rg.addColorStop(1, rgba(accent, 0));
      }
      ctx.fillStyle = rg;
      ctx.fillRect(ruleX, ruleY, ruleW, 5);
      ctx.fillStyle = accent;
      ctx.save();
      ctx.translate(align === 'center' ? x + maxWidth / 2 : ruleX + 8, ruleY + 2.5);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
  });
  // tagline / subtitle
  if (tagline.trim()) {
    const ty = taglineY ?? y + fitted.lines.length * lh + 24;
    ctx.font = `italic 600 ${Math.round(startSize * 0.36)}px ${SERIF}`;
    ctx.fillStyle = '#e8d9bb';
    ctx.textAlign = align === 'center' ? 'center' : 'left';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    const lines = wrapLines(ctx, tagline, maxWidth);
    lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, align === 'center' ? x + maxWidth / 2 : x, ty + i * startSize * 0.46));
  }
  ctx.restore();
}

export async function renderThumbnail(options: ThumbOptions): Promise<string> {
  const { width: W, height: H, layout, accent, title, kicker, character } = options;
  const vertical = H > W;
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load(`700 100px Cinzel`),
        document.fonts.load(`700 32px Inter`),
        document.fonts.load(`italic 600 44px "Cormorant Garamond"`),
      ]);
      await document.fonts.ready;
    } catch {
      // Fonts still render with fallbacks.
    }
  }
  if (layout === 'portrait' && character) {
    await loadCharacterImage(character);
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser does not support the 2D canvas used for thumbnails.');
  const tagline = 'History has secrets. We uncover them.';

  drawBackground(ctx, W, H, accent, vertical);

  if (layout === 'cinematic') {
    if (vertical) {
      drawAstrolabe(ctx, W * 0.5, H * 0.56, W * 0.42, accent, 0.55);
      drawBrand(ctx, W / 2, 96, 'center', accent, 30);
      drawTitleBlock(ctx, {
        x: 70, y: 330, maxWidth: W - 140, maxLines: 5, startSize: 126, lineHeight: 1.1, align: 'center',
        kickerSize: 26, kickerTracking: 6, accent, title, kicker, tagline, taglineY: H - 250,
      });
      // bottom ornament
      ctx.fillStyle = rgba(accent, 0.7);
      ctx.fillRect(W / 2 - 90, H - 150, 180, 3);
      ctx.beginPath();
      ctx.arc(W / 2, H - 148, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // classical colonnade silhouette
      ctx.fillStyle = 'rgba(4,11,21,0.6)';
      ctx.fillRect(W * 0.62, H - 120, W * 0.4, 8);
      [0.68, 0.77, 0.86, 0.95].forEach((u, i) => drawColumn(ctx, W * u, H + 18, 230 + (i % 2) * 14, 46, 'rgba(5,13,25,0.78)'));
      drawAstrolabe(ctx, W * 0.775, H * 0.48, H * 0.43, accent, 0.85);
      drawBrand(ctx, 110, 88, 'left', accent, 30);
      ctx.save();
      ctx.font = `600 20px ${SANS}`;
      ctx.fillStyle = 'rgba(240,215,155,0.72)';
      ctx.textAlign = 'right';
      drawTracking(ctx, 'A ChronoMyst Documentary', W - 110, 88, 3.4, 'right');
      ctx.restore();
      const scrim = ctx.createLinearGradient(0, 0, W * 0.68, 0);
      scrim.addColorStop(0, 'rgba(3,8,17,0.78)');
      scrim.addColorStop(0.72, 'rgba(3,8,17,0.28)');
      scrim.addColorStop(1, 'rgba(3,8,17,0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W * 0.7, H);
      drawTitleBlock(ctx, {
        x: 112, y: 318, maxWidth: 980, maxLines: 4, startSize: 128, lineHeight: 1.08, align: 'left',
        kickerSize: 27, kickerTracking: 6, accent, title, kicker, tagline, taglineY: H - 178,
      });
      ctx.fillStyle = rgba(accent, 0.55);
      ctx.fillRect(112, H - 76, 120, 3);
    }
  } else if (layout === 'map') {
    if (vertical) {
      drawBrand(ctx, W / 2, 96, 'center', accent, 30);
      drawTitleBlock(ctx, {
        x: 70, y: 315, maxWidth: W - 140, maxLines: 4, startSize: 118, lineHeight: 1.1, align: 'center',
        kickerSize: 25, kickerTracking: 5, accent, title, kicker, tagline, taglineY: H - 165,
      });
      drawMapMotif(ctx, 62, 720, W - 124, H - 940, accent);
    } else {
      drawBrand(ctx, 110, 88, 'left', accent, 30);
      const scrim = ctx.createLinearGradient(0, 0, W * 0.62, 0);
      scrim.addColorStop(0, 'rgba(3,8,17,0.8)');
      scrim.addColorStop(1, 'rgba(3,8,17,0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W * 0.62, H);
      drawTitleBlock(ctx, {
        x: 110, y: 340, maxWidth: 800, maxLines: 4, startSize: 120, lineHeight: 1.08, align: 'left',
        kickerSize: 26, kickerTracking: 5, accent, title, kicker, tagline, taglineY: H - 170,
      });
      drawMapMotif(ctx, W * 0.5, 92, W * 0.455, H - 184, accent);
    }
  } else {
    // portrait
    const img = character ? await loadCharacterImage(character) : null;
    if (vertical) {
      drawCharacterHalo(ctx, W * 0.5, H * 0.66, W * 0.5, accent);
      drawCharacter(ctx, img, W * 0.5, H + 12, H * 0.64);
      const scrim = ctx.createLinearGradient(0, 0, 0, H * 0.56);
      scrim.addColorStop(0, 'rgba(3,8,17,0.92)');
      scrim.addColorStop(0.75, 'rgba(3,8,17,0.62)');
      scrim.addColorStop(1, 'rgba(3,8,17,0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H * 0.58);
      drawBrand(ctx, W / 2, 92, 'center', accent, 30);
      drawTitleBlock(ctx, {
        x: 70, y: 300, maxWidth: W - 140, maxLines: 4, startSize: 122, lineHeight: 1.08, align: 'center',
        kickerSize: 25, kickerTracking: 5, accent, title, kicker, tagline, taglineY: H - 150,
      });
      if (character) {
        ctx.save();
        ctx.font = `700 22px ${SANS}`;
        ctx.fillStyle = 'rgba(240,215,155,0.86)';
        drawTracking(ctx, character.name, W / 2, 666, 4, 'center');
        ctx.restore();
      }
    } else {
      drawCharacterHalo(ctx, W * 0.74, H * 0.5, H * 0.6, accent);
      drawCharacter(ctx, img, W * 0.74, H + 8, H * 1.12);
      drawBrand(ctx, 110, 88, 'left', accent, 30);
      const scrim = ctx.createLinearGradient(0, 0, W * 0.66, 0);
      scrim.addColorStop(0, 'rgba(3,8,17,0.86)');
      scrim.addColorStop(0.66, 'rgba(3,8,17,0.36)');
      scrim.addColorStop(1, 'rgba(3,8,17,0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W * 0.66, H);
      drawTitleBlock(ctx, {
        x: 112, y: 330, maxWidth: 870, maxLines: 4, startSize: 124, lineHeight: 1.08, align: 'left',
        kickerSize: 27, kickerTracking: 5, accent, title, kicker, tagline, taglineY: H - 178,
      });
      if (character) {
        ctx.save();
        ctx.font = `700 21px ${SANS}`;
        ctx.fillStyle = 'rgba(240,215,155,0.86)';
        drawTracking(ctx, character.name, 112, H - 94, 4, 'left');
        ctx.restore();
      }
    }
  }

  drawVignette(ctx, W, H);
  // film grain: subtle deterministic speckle
  ctx.save();
  let seed = 991;
  for (let i = 0; i < 900; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const x = (seed / 2147483648) * W;
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const y = (seed / 2147483648) * H;
    ctx.fillStyle = `rgba(255,255,255,${0.012 + (i % 5) * 0.004})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
}
