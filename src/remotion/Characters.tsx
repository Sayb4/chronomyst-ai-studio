import React from 'react';
import type { CharacterDesign, CharacterPose, Expression } from '../../shared/types';
import { clampNum, shade, tween } from './helpers';

export interface CharacterRigProps {
  character: CharacterDesign;
  pose?: CharacterPose;
  expression?: Expression;
  /** Local time in seconds; drives breathing, blinking, walking and torch flicker. */
  time?: number;
  facing?: 'left' | 'right' | 'center';
  animate?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

interface PoseAngles {
  front: number;
  back: number;
  bob: number;
  lean: number;
}

function poseAngles(pose: CharacterPose, t: number, animate: boolean): PoseAngles {
  const walk = animate ? Math.sin(t * 5.2) : 0;
  switch (pose) {
    case 'walk':
      return { front: 10 + walk * 24, back: -10 - walk * 24, bob: animate ? Math.abs(Math.sin(t * 5.2)) * 7 : 0, lean: 1.5 };
    case 'point':
      return { front: -98, back: 7, bob: 0, lean: -1.2 };
    case 'read':
      return { front: 56, back: -50, bob: 0, lean: 1.2 };
    case 'torch':
      return { front: -152, back: 8, bob: 0, lean: -1 };
    case 'think':
      return { front: 134, back: -6, bob: 0, lean: 0.6 };
    case 'stand':
    default:
      return { front: 8 + walk * 1.5, back: -8 - walk * 1.5, bob: 0, lean: 0 };
  }
}

function handPosition(shoulderX: number, shoulderY: number, angleDeg: number, length = 124): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: shoulderX - Math.sin(a) * length, y: shoulderY + Math.cos(a) * length };
}

export const CharacterRig: React.FC<CharacterRigProps> = ({
  character,
  pose = 'stand',
  expression = 'neutral',
  time = 0,
  facing = 'center',
  animate = true,
  style,
  className,
}) => {
  const c = character;
  const p = `ch_${c.id.replace(/[^a-zA-Z0-9]/g, '')}_${c.seed}`;
  const seed = c.seed || 1;
  const angles = poseAngles(pose, time, animate);
  const breath = animate ? Math.sin(time * 1.7 + seed) * 0.006 : 0;
  const bob = angles.bob + (animate ? Math.sin(time * 1.5 + seed * 0.5) * 1.4 : 0);
  const blinkPhase = ((time + seed * 0.37) % 4.3 + 4.3) % 4.3;
  const blinking = animate && blinkPhase < 0.13;
  const mirrored = facing === 'left';
  const longGarment = c.outfit === 'robe' || c.outfit === 'dress' || c.outfit === 'vestment';
  const sleeveW = c.outfit === 'robe' || c.outfit === 'vestment' ? 48 : c.outfit === 'dress' ? 36 : 40;
  const darkOutfit = shade(c.outfitColor, -0.32);
  const lightOutfit = shade(c.outfitColor, 0.22);
  const skinDark = shade(c.skinTone, -0.2);
  const skinLight = shade(c.skinTone, 0.14);
  const hairDark = shade(c.hairColor, -0.3);
  const frontShoulder = { x: 252, y: 302 };
  const backShoulder = { x: 108, y: 302 };
  const frontHand = handPosition(frontShoulder.x, frontShoulder.y, angles.front);
  const backHand = handPosition(backShoulder.x, backShoulder.y, angles.back);

  const eyeY = 147;
  const eyeR = expression === 'amazed' ? 8 : expression === 'sorrowful' ? 5 : 7;
  const irisR = expression === 'amazed' ? 5.8 : 5;
  const gazeX = expression === 'curious' ? 2 : 0;
  const showEye = (cx: number, key: string) => {
    if (blinking) {
      return <path key={key} d={`M ${cx - 12} ${eyeY} Q ${cx} ${eyeY + 5} ${cx + 12} ${eyeY}`} stroke="#2a1a14" strokeWidth={3.2} fill="none" strokeLinecap="round" />;
    }
    return (
      <g key={key}>
        <ellipse cx={cx} cy={eyeY} rx={13} ry={eyeR} fill="#f7efe2" />
        <circle cx={cx + gazeX} cy={eyeY + 0.5} r={irisR} fill={expression === 'amazed' ? '#5e7f59' : shade(c.hairColor, 0.12)} />
        <circle cx={cx + gazeX} cy={eyeY + 0.5} r={irisR * 0.48} fill="#140d0a" />
        <circle cx={cx + gazeX - 1.8} cy={eyeY - 1.8} r={1.55} fill="#fff" opacity={0.92} />
        <path d={`M ${cx - 14} ${eyeY - eyeR - 2} Q ${cx} ${eyeY - eyeR - 6} ${cx + 14} ${eyeY - eyeR - 2}`} stroke="#2a1a14" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </g>
    );
  };

  const brow = (side: 'left' | 'right') => {
    const x1 = side === 'left' ? 144 : 189;
    const x2 = side === 'left' ? 170 : 215;
    const outer = side === 'left' ? x1 : x2;
    const inner = side === 'left' ? x2 : x1;
    let yOuter = 127;
    let yInner = 126;
    switch (expression) {
      case 'curious':
        yOuter = side === 'left' ? 120 : 128;
        yInner = side === 'left' ? 120 : 128;
        break;
      case 'worried':
        yOuter = 132;
        yInner = 122;
        break;
      case 'stern':
        yOuter = 121;
        yInner = 133;
        break;
      case 'amazed':
        yOuter = 116;
        yInner = 113;
        break;
      case 'sorrowful':
        yOuter = 133;
        yInner = 124;
        break;
      default:
        yOuter = 127;
        yInner = 126;
    }
    if (expression === 'curious' && side === 'left') {
      // One raised brow: draw a small arc instead of a line.
      return <path key={side} d={`M ${x1} 123 Q 157 113 ${x2} 122`} stroke={hairDark} strokeWidth={6.5} fill="none" strokeLinecap="round" />;
    }
    return <line key={side} x1={outer} y1={yOuter} x2={inner} y2={yInner} stroke={hairDark} strokeWidth={6.5} strokeLinecap="round" />;
  };

  const mouth = () => {
    switch (expression) {
      case 'curious':
        return (
          <g>
            <ellipse cx={180} cy={191} rx={7.5} ry={5.5} fill="#4f221f" />
            <path d="M 172 189 Q 180 185 188 189" stroke="#7a3a32" strokeWidth={2} fill="none" />
          </g>
        );
      case 'worried':
        return <path d="M 163 194 Q 180 181 197 194" stroke="#6a2f2a" strokeWidth={4.5} fill="none" strokeLinecap="round" />;
      case 'stern':
        return (
          <g>
            <line x1={165} y1={191} x2={195} y2={188} stroke="#5a2824" strokeWidth={4.8} strokeLinecap="round" />
            <path d="M 171 199 Q 180 195 189 199" stroke={skinDark} strokeWidth={2.4} fill="none" opacity={0.5} />
          </g>
        );
      case 'amazed':
        return (
          <g>
            <ellipse cx={180} cy={193} rx={11} ry={14} fill="#431c19" />
            <path d="M 171 185 Q 180 181 189 185 L 188 189 Q 180 187 172 189 Z" fill="#f3eadb" />
            <ellipse cx={180} cy={202} rx={6} ry={3.5} fill="#9c4c47" />
          </g>
        );
      case 'sorrowful':
        return <path d="M 164 196 Q 180 183 196 196" stroke="#6a2f2a" strokeWidth={4.4} fill="none" strokeLinecap="round" />;
      case 'neutral':
      default:
        return <path d="M 165 189 Q 180 196 195 189" stroke="#6a2f2a" strokeWidth={4.2} fill="none" strokeLinecap="round" />;
    }
  };

  const hairBack = () => {
    if (c.hairStyle === 'long' || c.hairStyle === 'wavy') {
      const extra = c.hairStyle === 'wavy' ? 18 : 0;
      return (
        <path
          d={`M 110 128 C 92 170 100 232 92 290 C 112 300 136 286 140 258 L 150 214 L 210 214 L 220 258 C 224 286 248 300 268 290 C 260 232 ${268 + extra} ${170 + extra} 250 128 Z`}
          fill={hairDark}
        />
      );
    }
    if (c.hairStyle === 'braided') {
      return (
        <g fill={hairDark}>
          <path d="M 112 130 C 100 175 104 220 98 260 L 142 240 L 146 190 Z" />
          <path d="M 248 130 C 260 175 256 220 262 260 L 218 240 L 214 190 Z" />
        </g>
      );
    }
    if (c.hairStyle === 'bun') {
      return <circle cx={180} cy={64} r={32} fill={hairDark} />;
    }
    return null;
  };

  const hairFront = () => {
    if (c.hairStyle === 'bald') {
      return (
        <g>
          <path d="M 122 148 C 120 166 120 180 126 192 L 132 150 Z" fill={c.hairColor} />
          <path d="M 238 148 C 240 166 240 180 234 192 L 228 150 Z" fill={c.hairColor} />
          <path d="M 156 96 Q 180 86 204 96" stroke={skinLight} strokeWidth={6} fill="none" opacity={0.35} strokeLinecap="round" />
        </g>
      );
    }
    if (c.hairStyle === 'curly') {
      return (
        <g fill={c.hairColor}>
          {Array.from({ length: 11 }, (_, i) => {
            const a = Math.PI + (i / 10) * Math.PI;
            return <circle key={i} cx={180 + Math.cos(a) * 61} cy={142 + Math.sin(a) * 58} r={23} />;
          })}
          <path d="M 122 142 C 128 102 152 88 180 88 C 208 88 232 102 238 142 C 222 120 204 114 180 114 C 156 114 138 122 122 142 Z" fill={c.hairColor} />
        </g>
      );
    }
    const part = c.id.length % 2 === 0 ? 1 : -1;
    return (
      <g fill={c.hairColor}>
        <path d={`M 120 150 C 116 100 146 78 180 78 C 214 78 244 100 240 150 C 230 122 210 108 188 108 C 162 108 138 118 120 150 Z`} />
        <path d={`M ${180 + part * 6} 80 C ${196 + part * 14} 88 ${216 + part * 12} 104 ${236} 124 C ${226 + part * 4} 94 ${204 + part * 4} 80 ${180 + part * 6} 80 Z`} fill={shade(c.hairColor, 0.12)} opacity={0.7} />
        {(c.hairStyle === 'long' || c.hairStyle === 'braided') && (
          <>
            <path d="M 122 140 C 116 190 118 236 124 270 C 134 240 132 190 136 150 Z" fill={c.hairColor} />
            <path d="M 238 140 C 244 190 242 236 236 270 C 226 240 228 190 224 150 Z" fill={c.hairColor} />
          </>
        )}
        {c.hairStyle === 'wavy' && (
          <>
            <path d="M 124 140 C 112 182 128 214 118 254 C 134 236 138 196 136 150 Z" fill={c.hairColor} />
            <path d="M 236 140 C 248 182 232 214 242 254 C 226 236 222 196 224 150 Z" fill={c.hairColor} />
          </>
        )}
      </g>
    );
  };

  const accessory = () => {
    const gold = '#d8b25a';
    switch (c.accessory) {
      case 'crown':
        return (
          <g>
            <path d="M 140 92 L 146 52 L 164 72 L 180 42 L 196 72 L 214 52 L 220 92 Z" fill={gold} stroke="#7a5a20" strokeWidth={3} />
            <rect x={139} y={86} width={82} height={14} rx={4} fill="#b88a34" />
            <circle cx={180} cy={78} r={5} fill="#8f2d2d" />
            <circle cx={157} cy={80} r={3.5} fill="#f4e6c0" />
            <circle cx={203} cy={80} r={3.5} fill="#f4e6c0" />
          </g>
        );
      case 'laurel':
        return (
          <g>
            {[0, 1, 2, 3, 4].map((i) => {
              const side = i < 3 ? -1 : 1;
              const k = i < 3 ? i : i - 3;
              const x = 180 + side * (72 - k * 14);
              const y = 110 - k * 8;
              return <ellipse key={i} cx={x} cy={y} rx={17} ry={7} fill={gold} transform={`rotate(${side * (-38 + k * 14)} ${x} ${y})`} opacity={0.95} />;
            })}
            <path d="M 120 124 Q 180 68 240 124" stroke={gold} strokeWidth={3.5} fill="none" opacity={0.8} />
          </g>
        );
      case 'glasses':
        return (
          <g fill="none" stroke="#e3cf9e" strokeWidth={4}>
            <circle cx={157} cy={eyeY + 1} r={20} fill="rgba(210,230,255,0.08)" />
            <circle cx={203} cy={eyeY + 1} r={20} fill="rgba(210,230,255,0.08)" />
            <path d="M 177 147 Q 180 142 183 147" />
            <line x1={137} y1={146} x2={121} y2={150} />
            <line x1={223} y1={146} x2={239} y2={150} />
          </g>
        );
      case 'monocle':
        return (
          <g>
            <circle cx={203} cy={eyeY + 1} r={22} fill="rgba(210,230,255,0.08)" stroke={gold} strokeWidth={4.5} />
            <path d="M 222 160 Q 244 196 236 244" stroke={gold} strokeWidth={2.5} fill="none" />
          </g>
        );
      case 'hat':
        return (
          <g>
            <ellipse cx={180} cy={94} rx={98} ry={21} fill={shade(c.outfitColor, -0.35)} />
            <path d="M 136 94 C 136 48 152 30 180 30 C 208 30 224 48 224 94 Z" fill={c.outfitColor} />
            <rect x={134} y={80} width={92} height={16} rx={4} fill={c.trimColor} />
            <ellipse cx={180} cy={94} rx={98} ry={21} fill="none" stroke={shade(c.outfitColor, 0.15)} strokeWidth={4} opacity={0.6} />
            <path d="M 180 34 Q 190 50 184 78" stroke={shade(c.outfitColor, 0.18)} strokeWidth={3} fill="none" opacity={0.5} />
          </g>
        );
      case 'helmet':
        return (
          <g>
            <path d="M 122 148 C 120 92 146 66 180 66 C 214 66 240 92 238 148 L 222 148 L 222 118 L 138 118 L 138 148 Z" fill="#8b939c" />
            <path d="M 180 68 L 192 142 L 168 142 Z" fill="#a7afb8" />
            <rect x={120} y={140} width={20} height={62} rx={6} fill="#7a828b" />
            <rect x={220} y={140} width={20} height={62} rx={6} fill="#7a828b" />
            <path d="M 132 98 Q 180 80 228 98" stroke="#c9d0d7" strokeWidth={5} fill="none" opacity={0.55} />
          </g>
        );
      case 'hood':
        return (
          <g>
            <path d="M 100 214 C 92 112 128 56 180 56 C 232 56 268 112 260 214 L 228 198 C 234 136 214 100 180 100 C 146 100 126 136 132 198 Z" fill={shade(c.outfitColor, -0.12)} />
            <path d="M 104 212 C 96 118 132 62 180 62 C 228 62 264 118 256 212" stroke={c.trimColor} strokeWidth={4} fill="none" opacity={0.55} />
          </g>
        );
      case 'veil':
        return (
          <g>
            <path d="M 116 112 C 124 68 150 52 180 52 C 210 52 236 68 244 112 C 254 180 264 226 258 262 C 236 246 226 240 214 230 L 214 150 L 146 150 L 146 230 C 134 240 124 246 102 262 C 96 226 106 180 116 112 Z" fill={c.trimColor} opacity={0.36} />
            <path d="M 116 112 C 124 68 150 52 180 52 C 210 52 236 68 244 112" stroke={c.trimColor} strokeWidth={5} fill="none" opacity={0.75} />
          </g>
        );
      default:
        return null;
    }
  };

  const torsoBase = () => (
    <g>
      {/* back arm */}
      <g transform={`rotate(${angles.back} ${backShoulder.x} ${backShoulder.y})`}>
        <path d={`M ${backShoulder.x} ${backShoulder.y - 14} Q ${backShoulder.x - 14} ${backShoulder.y + 40} ${backShoulder.x - 8} ${backShoulder.y + 92}`} stroke={shade(c.outfitColor, -0.22)} strokeWidth={sleeveW - 4} strokeLinecap="round" fill="none" />
        <rect x={backShoulder.x - 30} y={backShoulder.y + 96} width={44} height={18} rx={7} fill={c.trimColor} opacity={0.95} transform={`rotate(${angles.back} ${backShoulder.x} ${backShoulder.y})`} />
        <circle cx={backHand.x} cy={backHand.y + 6} r={17} fill={skinDark} />
      </g>

      {/* legs / shoes for non-long garments */}
      {!longGarment && (
        <g>
          {c.outfit === 'dress' ? null : (
            <>
              <path d="M 140 458 L 178 458 L 174 688 L 140 688 Z" fill={shade(darkOutfit, -0.05)} />
              <path d="M 182 458 L 220 458 L 220 688 L 186 688 Z" fill={darkOutfit} />
              <path d="M 143 470 L 144 680" stroke={shade(darkOutfit, 0.18)} strokeWidth={4} opacity={0.4} />
              <path d="M 186 470 L 190 680" stroke={shade(darkOutfit, 0.18)} strokeWidth={4} opacity={0.4} />
            </>
          )}
          <path d="M 138 684 Q 122 688 116 706 Q 138 716 178 706 L 178 686 Z" fill="#1a1310" />
          <path d="M 182 686 L 182 706 Q 222 716 244 706 Q 238 688 222 684 Z" fill="#1a1310" />
        </g>
      )}

      {/* long garment silhouette */}
      {longGarment && (
        <g>
          <path d="M 128 252 Q 180 232 232 252 L 260 694 Q 180 726 100 694 Z" fill={`url(#${p}_outfit)`} />
          <path d="M 180 300 L 180 706" stroke={shade(c.outfitColor, -0.2)} strokeWidth={3} opacity={0.35} />
          <path d="M 148 300 L 142 698 M 212 300 L 218 698" stroke={shade(c.outfitColor, -0.18)} strokeWidth={2.5} opacity={0.3} />
          {c.outfit !== 'dress' && (
            <>
              <path d="M 106 674 Q 180 706 256 674 L 260 696 Q 180 728 100 696 Z" fill={c.trimColor} opacity={0.92} />
              <path d="M 170 300 L 174 690 M 190 300 L 186 690" stroke={c.trimColor} strokeWidth={5} opacity={0.85} />
            </>
          )}
          {c.outfit === 'dress' && (
            <>
              <path d="M 112 662 Q 180 692 250 662 L 254 688 Q 180 716 106 688 Z" fill={c.trimColor} opacity={0.85} />
              <path d="M 146 252 Q 180 288 214 252" stroke={c.trimColor} strokeWidth={6} fill="none" opacity={0.85} />
            </>
          )}
          {c.outfit === 'vestment' && (
            <>
              <path d="M 180 300 L 180 700" stroke={c.trimColor} strokeWidth={16} opacity={0.6} />
              {[360, 420, 480, 540, 600].map((y) => (
                <line key={y} x1={164} y1={y} x2={196} y2={y} stroke={shade(c.trimColor, -0.35)} strokeWidth={3} opacity={0.8} />
              ))}
            </>
          )}
        </g>
      )}

      {/* base torso */}
      <path d="M 132 258 Q 180 230 228 258 L 228 330 Q 224 388 218 446 L 142 446 Q 136 388 132 330 Z" fill={`url(#${p}_outfit)`} />
      <path d="M 132 258 Q 180 232 228 258" stroke={c.trimColor} strokeWidth={5} fill="none" opacity={0.6} />

      {/* outfit-specific bodice layers */}
      {c.outfit === 'tunic' && (
        <>
          <path d="M 142 440 L 218 440 L 232 606 Q 180 624 128 606 Z" fill={shade(c.outfitColor, -0.08)} />
          <path d="M 134 592 Q 180 610 226 592" stroke={c.trimColor} strokeWidth={6} fill="none" opacity={0.9} />
          <line x1={180} y1={446} x2={180} y2={610} stroke={shade(c.outfitColor, 0.2)} strokeWidth={3} opacity={0.5} />
        </>
      )}

      {(c.outfit === 'coat' || c.outfit === 'explorer') && (
        <>
          <path d="M 150 252 L 180 330 L 142 646 L 104 634 L 130 400 Z" fill={c.outfitColor} />
          <path d="M 210 252 L 180 330 L 218 646 L 256 634 L 230 400 Z" fill={shade(c.outfitColor, 0.06)} />
          <path d="M 180 330 L 172 450 L 180 446 L 188 450 Z" fill={shade(c.outfitColor, 0.5)} />
          <path d="M 150 252 L 168 310 L 148 324 L 136 268 Z" fill={shade(c.outfitColor, 0.2)} stroke={c.trimColor} strokeWidth={3} />
          <path d="M 210 252 L 192 310 L 212 324 L 224 268 Z" fill={shade(c.outfitColor, 0.2)} stroke={c.trimColor} strokeWidth={3} />
          {[356, 392, 428].map((y) => (
            <circle key={y} cx={162} cy={y} r={5} fill={c.trimColor} />
          ))}
          {c.outfit === 'explorer' && (
            <>
              <path d="M 150 260 L 234 520" stroke={c.trimColor} strokeWidth={9} opacity={0.8} />
              <rect x={224} y={498} width={44} height={56} rx={8} fill={shade(c.outfitColor, -0.25)} stroke={c.trimColor} strokeWidth={3} />
            </>
          )}
          <path d="M 104 634 L 142 646 M 218 646 L 256 634" stroke={c.trimColor} strokeWidth={5} opacity={0.65} />
        </>
      )}

      {c.outfit === 'sailor' && (
        <>
          <path d="M 146 250 L 180 326 L 214 250 L 226 268 L 192 336 L 180 320 L 168 336 L 134 268 Z" fill={shade(c.outfitColor, 0.25)} />
          <path d="M 164 268 Q 180 300 196 268" stroke={c.trimColor} strokeWidth={7} fill="none" />
          <path d="M 152 424 L 208 424 L 216 512 L 144 512 Z" fill={shade(c.outfitColor, -0.1)} />
          {[372, 400, 428, 456, 484].map((y) => (
            <g key={y}>
              <circle cx={160} cy={y} r={4.5} fill={c.trimColor} />
              <circle cx={200} cy={y} r={4.5} fill={c.trimColor} />
            </g>
          ))}
          <path d="M 144 508 L 216 508" stroke={c.trimColor} strokeWidth={6} />
        </>
      )}

      {c.outfit === 'suit' && (
        <>
          <path d="M 150 252 L 180 336 L 210 252 L 222 262 L 188 370 L 172 370 L 138 262 Z" fill={shade(c.outfitColor, 0.3)} />
          <path d="M 180 262 L 188 356 L 180 382 L 172 356 Z" fill="#e9e1d2" />
          <path d="M 180 282 L 187 300 L 180 360 L 173 300 Z" fill="#7a2f2f" />
          <path d="M 150 252 L 172 370 L 144 394 L 134 268 Z" fill={shade(c.outfitColor, 0.08)} />
          <path d="M 210 252 L 188 370 L 216 394 L 226 268 Z" fill={shade(c.outfitColor, 0.08)} />
          <path d="M 142 444 L 218 444 L 222 522 Q 180 536 138 522 Z" fill={shade(c.outfitColor, -0.06)} />
          <circle cx={180} cy={420} r={6} fill={c.trimColor} />
        </>
      )}

      {c.outfit === 'armor' && (
        <>
          <path d="M 138 256 Q 180 238 222 256 L 224 330 Q 218 384 212 438 L 148 438 Q 142 384 136 330 Z" fill={`url(#${p}_metal)`} />
          <path d="M 180 300 L 180 436" stroke="#c7d0d8" strokeWidth={4} opacity={0.45} />
          <path d="M 146 322 Q 180 344 214 322" stroke="#c7d0d8" strokeWidth={4} fill="none" opacity={0.5} />
          <ellipse cx={128} cy={280} rx={38} ry={26} fill="#8e979f" />
          <ellipse cx={232} cy={280} rx={38} ry={26} fill="#8e979f" />
          <ellipse cx={128} cy={280} rx={38} ry={26} fill="none" stroke={c.trimColor} strokeWidth={5} />
          <ellipse cx={232} cy={280} rx={38} ry={26} fill="none" stroke={c.trimColor} strokeWidth={5} />
          {[452, 486, 520].map((y, i) => (
            <path key={y} d={`M ${148 + i * 4} ${y} L ${212 - i * 4} ${y} L ${214 - i * 4} ${y + 34} L ${146 + i * 4} ${y + 34} Z`} fill={shade('#7c858e', -i * 0.08)} stroke="#aab3ba" strokeWidth={2} />
          ))}
        </>
      )}

      {c.outfit !== 'armor' && (
        <g>
          <rect x={140} y={424} width={80} height={22} rx={5} fill={shade(c.outfitColor, -0.42)} />
          <rect x={168} y={422} width={24} height={26} rx={4} fill={c.trimColor} />
          <rect x={174} y={428} width={12} height={14} rx={2} fill={shade(c.outfitColor, -0.4)} />
        </g>
      )}

      {/* neck and collar */}
      <rect x={163} y={196} width={34} height={46} rx={12} fill={skinDark} />
      <path d="M 150 250 Q 180 278 210 250" stroke={c.trimColor} strokeWidth={6} fill="none" opacity={0.85} />

      {/* head */}
      <g>
        <ellipse cx={121} cy={152} rx={12} ry={17} fill={c.skinTone} />
        <ellipse cx={239} cy={152} rx={12} ry={17} fill={c.skinTone} />
        {hairBack()}
        <path d="M 180 80 C 218 80 241 108 241 148 C 241 188 218 222 180 226 C 142 222 119 188 119 148 C 119 108 142 80 180 80 Z" fill={`url(#${p}_skin)`} />
        <path d="M 150 108 Q 132 130 132 154" stroke={skinLight} strokeWidth={5} fill="none" opacity={0.35} strokeLinecap="round" />
        {c.beard && (
          <g>
            <path d="M 124 158 C 128 212 148 242 180 246 C 212 242 232 212 236 158 C 228 200 208 208 180 208 C 152 208 132 200 124 158 Z" fill={c.hairColor} />
            <path d="M 150 186 Q 165 176 180 184 Q 195 176 210 186" stroke={shade(c.hairColor, 0.12)} strokeWidth={7} fill="none" strokeLinecap="round" />
          </g>
        )}
        {/* nose */}
        <path d="M 180 148 Q 170 170 177 176 Q 184 180 191 175" stroke={skinDark} strokeWidth={3.6} fill="none" strokeLinecap="round" />
        {/* blush for expressive faces */}
        {(expression === 'curious' || expression === 'amazed') && (
          <>
            <ellipse cx={142} cy={172} rx={13} ry={7} fill="#c96f63" opacity={0.16} />
            <ellipse cx={218} cy={172} rx={13} ry={7} fill="#c96f63" opacity={0.16} />
          </>
        )}
        {showEye(157, 'left-eye')}
        {showEye(203, 'right-eye')}
        {expression === 'sorrowful' && (
          <>
            <path d="M 143 139 Q 157 134 171 140" stroke={skinDark} strokeWidth={4} fill="none" opacity={0.55} strokeLinecap="round" />
            <path d="M 189 140 Q 203 134 217 139" stroke={skinDark} strokeWidth={4} fill="none" opacity={0.55} strokeLinecap="round" />
          </>
        )}
        {brow('left')}
        {brow('right')}
        {mouth()}
        {hairFront()}
        {accessory()}
      </g>
    </g>
  );

  const propScroll = () => {
    if (pose !== 'read') return null;
    const cx = (frontHand.x + backHand.x) / 2;
    const cy = (frontHand.y + backHand.y) / 2 + 12;
    return (
      <g transform={`rotate(-8 ${cx} ${cy})`}>
        <rect x={cx - 62} y={cy - 19} width={124} height={38} rx={4} fill="#ead9b3" stroke="#b08b4f" strokeWidth={3} />
        {[0, 1, 2].map((i) => (
          <line key={i} x1={cx - 44} y1={cy - 8 + i * 9} x2={cx + 40 - i * 12} y2={cy - 8 + i * 9} stroke="#8c6d45" strokeWidth={2.5} opacity={0.65} />
        ))}
        <rect x={cx - 72} y={cy - 25} width={16} height={50} rx={7} fill="#c9ae7a" stroke="#8c6d45" strokeWidth={3} />
        <rect x={cx + 56} y={cy - 25} width={16} height={50} rx={7} fill="#c9ae7a" stroke="#8c6d45" strokeWidth={3} />
        <rect x={cx - 9} y={cy - 21} width={18} height={42} rx={2} fill="#c9a250" opacity={0.85} />
      </g>
    );
  };

  const propTorch = () => {
    if (pose !== 'torch') return null;
    const fx = frontHand.x;
    const fy = frontHand.y;
    const flick = animate ? Math.sin(time * 13 + seed) * 3 : 0;
    return (
      <g>
        <circle cx={fx + 4} cy={fy - 138} r={92} fill={`url(#${p}_torchglow)`} />
        <g transform={`rotate(${-8 + flick * 0.4} ${fx} ${fy})`}>
          <rect x={fx - 5} y={fy - 128} width={11} height={150} rx={4} fill="#3a2415" />
          <rect x={fx - 11} y={fy - 132} width={23} height={16} rx={3} fill="#8c6b3a" />
          <path d={`M ${fx - 19} ${fy - 130} Q ${fx - 24 + flick} ${fy - 168} ${fx + 2} ${fy - 198} Q ${fx + 26 + flick} ${fy - 162} ${fx + 20} ${fy - 130} Q ${fx + 2} ${fy - 118} ${fx - 19} ${fy - 130} Z`} fill="#ff9f3e" />
          <path d={`M ${fx - 9} ${fy - 132} Q ${fx - 10 + flick} ${fy - 158} ${fx + 2} ${fy - 178} Q ${fx + 15 + flick} ${fy - 152} ${fx + 11} ${fy - 132} Q ${fx + 2} ${fy - 124} ${fx - 9} ${fy - 132} Z`} fill="#ffe08a" />
          <circle cx={fx + 2} cy={fy - 142} r={6} fill="#fff6d8" />
        </g>
      </g>
    );
  };

  const frontArm = () => (
    <g transform={`rotate(${angles.front} ${frontShoulder.x} ${frontShoulder.y})`}>
      <path d={`M ${frontShoulder.x} ${frontShoulder.y - 14} Q ${frontShoulder.x + 16} ${frontShoulder.y + 40} ${frontShoulder.x + 8} ${frontShoulder.y + 96}`} stroke={`url(#${p}_sleeve)`} strokeWidth={sleeveW} strokeLinecap="round" fill="none" />
      <path d={`M ${frontShoulder.x} ${frontShoulder.y - 12} Q ${frontShoulder.x + 16} ${frontShoulder.y + 40} ${frontShoulder.x + 8} ${frontShoulder.y + 92}`} stroke={shade(c.outfitColor, -0.25)} strokeWidth={3} fill="none" opacity={0.35} />
      <rect x={frontShoulder.x - 13} y={frontShoulder.y + 98} width={46} height={19} rx={7} fill={c.trimColor} />
      <circle cx={frontHand.x} cy={frontHand.y + 8} r={18} fill={c.skinTone} />
      <path d={`M ${frontHand.x - 8} ${frontHand.y + 2} Q ${frontHand.x - 2} ${frontHand.y + 12} ${frontHand.x + 9} ${frontHand.y + 4}`} stroke={skinDark} strokeWidth={2.4} fill="none" opacity={0.5} />
    </g>
  );

  return (
    <svg
      viewBox="0 0 360 760"
      className={className}
      style={{ width: '100%', height: '100%', overflow: 'visible', ...style }}
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label={`${c.name} — ${c.role}`}
    >
      <defs>
        <linearGradient id={`${p}_skin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="55%" stopColor={c.skinTone} />
          <stop offset="100%" stopColor={skinDark} />
        </linearGradient>
        <linearGradient id={`${p}_outfit`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={lightOutfit} />
          <stop offset="45%" stopColor={c.outfitColor} />
          <stop offset="100%" stopColor={darkOutfit} />
        </linearGradient>
        <linearGradient id={`${p}_sleeve`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={lightOutfit} />
          <stop offset="60%" stopColor={c.outfitColor} />
          <stop offset="100%" stopColor={darkOutfit} />
        </linearGradient>
        <linearGradient id={`${p}_metal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4ccd4" />
          <stop offset="45%" stopColor="#7e8892" />
          <stop offset="100%" stopColor="#4c545d" />
        </linearGradient>
        <radialGradient id={`${p}_torchglow`}>
          <stop offset="0%" stopColor="#ffd27d" stopOpacity={0.72} />
          <stop offset="40%" stopColor="#ff9f45" stopOpacity={0.28} />
          <stop offset="100%" stopColor="#ff9f45" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* soft ground shadow */}
      <ellipse cx={180} cy={716} rx={104} ry={18} fill="#000" opacity={0.35} />
      <g transform={`translate(180 ${bob + 712}) rotate(${angles.lean}) scale(1 ${clampNum(1 + breath, 0.98, 1.02)}) translate(-180 -712)`}>
        <g transform={mirrored ? 'translate(360 0) scale(-1 1)' : undefined}>
          {propTorch()}
          {propScroll()}
          {torsoBase()}
          {frontArm()}
        </g>
      </g>
    </svg>
  );
};
