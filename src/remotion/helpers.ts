import { gsap } from 'gsap';
import type { CameraMove, TimeOfDay } from '../../shared/types';

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function clampNum(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** GSAP-eased interpolation. All scene motion is a pure function of time. */
export function tween(progress: number, from: number, to: number, ease = 'power2.out'): number {
  const fn = gsap.parseEase(ease) ?? ((x: number) => x);
  return from + (to - from) * fn(clamp01(progress));
}

/** Staggered progress for item `index` of `count`. */
export function stagger(progress: number, index: number, count: number, overlap = 0.65, span = 0.7): number {
  if (count <= 1) return clamp01(progress / span);
  const step = (span * overlap) / (count - 1);
  const start = index * step;
  const dur = Math.max(0.1, span - start);
  return clamp01((progress - start) / dur);
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shade(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const n = parseInt(clean, 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (amount >= 0) {
    r = Math.round(r + (255 - r) * amount);
    g = Math.round(g + (255 - g) * amount);
    b = Math.round(b + (255 - b) * amount);
  } else {
    const f = 1 + amount;
    r = Math.round(r * f);
    g = Math.round(g * f);
    b = Math.round(b * f);
  }
  return `#${[r, g, b].map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('')}`;
}

export function rgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(214,166,74,${alpha})`;
  const n = parseInt(clean, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export interface CameraState {
  x: number;
  y: number;
  scale: number;
  rotate: number;
}

/** Base camera path. Positive y moves the camera up (content moves down). */
export function cameraState(move: CameraMove, p: number): CameraState {
  switch (move) {
    case 'push-in':
      return { x: 0, y: tween(p, 0, 18, 'sine.inOut'), scale: tween(p, 1.0, 1.12, 'sine.inOut'), rotate: 0 };
    case 'pull-out':
      return { x: 0, y: tween(p, 12, 0, 'sine.inOut'), scale: tween(p, 1.14, 1.0, 'sine.inOut'), rotate: 0 };
    case 'pan-left':
      return { x: tween(p, 80, -80, 'sine.inOut'), y: 0, scale: 1.08, rotate: 0 };
    case 'pan-right':
      return { x: tween(p, -80, 80, 'sine.inOut'), y: 0, scale: 1.08, rotate: 0 };
    case 'crane-up':
      return { x: 0, y: tween(p, 70, -60, 'sine.inOut'), scale: tween(p, 1.06, 1.1, 'sine.inOut'), rotate: 0 };
    case 'orbit':
      return { x: tween(p, -40, 40, 'sine.inOut'), y: 8, scale: tween(p, 1.07, 1.1, 'sine.inOut'), rotate: tween(p, -1.4, 1.4, 'sine.inOut') };
    case 'static':
    default:
      return { x: 0, y: 0, scale: tween(p, 1.0, 1.035, 'sine.inOut'), rotate: 0 };
  }
}

export interface SkyPalette {
  top: string;
  bottom: string;
  sun: string;
  glow: string;
  haze: string;
  landFar: string;
  landNear: string;
  foreground: string;
  warm: string;
  isNight: boolean;
}

export const SKY: Record<TimeOfDay, SkyPalette> = {
  dawn: {
    top: '#15203b',
    bottom: '#e39a63',
    sun: '#ffe2b0',
    glow: '#ffb56b',
    haze: '#d48a63',
    landFar: '#3a3550',
    landNear: '#1b1a2b',
    foreground: '#080c16',
    warm: '#ffbd73',
    isNight: false,
  },
  day: {
    top: '#3e6f9e',
    bottom: '#e6c79c',
    sun: '#fff3d6',
    glow: '#ffd79b',
    haze: '#e7cfae',
    landFar: '#6c7b85',
    landNear: '#33424e',
    foreground: '#0b1119',
    warm: '#ffd08a',
    isNight: false,
  },
  dusk: {
    top: '#0b1630',
    bottom: '#b65f49',
    sun: '#ffd4a0',
    glow: '#ff9860',
    haze: '#8f5a5f',
    landFar: '#2a2c46',
    landNear: '#15182b',
    foreground: '#070b15',
    warm: '#ffb166',
    isNight: false,
  },
  night: {
    top: '#040b1a',
    bottom: '#183253',
    sun: '#e8ecf5',
    glow: '#8fb6e6',
    haze: '#27415f',
    landFar: '#11243c',
    landNear: '#0a1527',
    foreground: '#030711',
    warm: '#ffb65e',
    isNight: true,
  },
};
