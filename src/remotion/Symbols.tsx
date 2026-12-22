import React from 'react';
import type { SymbolKind } from '../../shared/types';

interface SymbolProps {
  kind: SymbolKind;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
  glow?: boolean;
}

/** Procedural line-art artifacts used on title, evidence and finale cards. */
export const ArtifactSymbol: React.FC<SymbolProps> = ({ kind, color = '#d6a64a', className, style, glow = false }) => {
  const stroke = color;
  const dim = 'rgba(4,10,20,0.55)';
  const fillSoft = 'rgba(214,166,74,0.12)';
  const common = { fill: 'none', stroke, strokeWidth: 3.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 220 220" className={className} style={{ width: '100%', height: '100%', overflow: 'visible', ...style }} role="img" aria-label={`${kind} artifact illustration`}>
      <defs>
        <radialGradient id={`sym_glow_${kind}`}>
          <stop offset="0%" stopColor={color} stopOpacity={glow ? 0.4 : 0.22} />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={110} cy={110} r={106} fill={`url(#sym_glow_${kind})`} />
      {kind === 'scroll' && (
        <g>
          <path d="M 54 62 Q 110 44 166 62 L 160 158 Q 110 178 60 158 Z" fill={dim} stroke={stroke} strokeWidth={3.2} />
          <path d="M 54 62 Q 36 64 35 82 Q 34 98 52 100 M 166 62 Q 186 62 186 82 Q 186 98 168 100" {...common} />
          <path d="M 60 158 Q 42 160 42 176 Q 42 192 60 190 M 160 158 Q 180 158 180 176 Q 180 192 162 190" {...common} />
          {[84, 100, 116, 132].map((y, i) => (
            <path key={y} d={`M 78 ${y} Q 110 ${y - 6} ${142 - (i % 2) * 16} ${y}`} {...common} strokeWidth={2.4} opacity={0.75} />
          ))}
          <circle cx={110} cy={62} r={7} fill={fillSoft} stroke={stroke} strokeWidth={2.5} />
          <path d="M 104 76 L 116 76 L 113 112 L 110 118 L 107 112 Z" fill={fillSoft} stroke={stroke} strokeWidth={2.2} />
        </g>
      )}
      {kind === 'amphora' && (
        <g>
          <path d="M 92 40 L 128 40 L 122 58 Q 158 72 156 116 Q 152 160 128 174 L 132 190 L 88 190 L 92 174 Q 68 160 64 116 Q 62 72 98 58 Z" fill={dim} stroke={stroke} strokeWidth={3.2} />
          <path d="M 70 90 Q 32 88 36 120 Q 40 144 66 142 M 150 90 Q 188 88 184 120 Q 180 144 154 142" {...common} />
          <path d="M 72 84 Q 110 96 148 84 M 70 110 Q 110 122 150 110" {...common} strokeWidth={2.4} opacity={0.7} />
          <path d="M 76 136 Q 110 150 144 136" {...common} strokeWidth={2.2} opacity={0.6} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={88 + i * 11} cy={104 + (i % 2) * 8} r={3} fill={stroke} opacity={0.7} />
          ))}
        </g>
      )}
      {kind === 'tablet' && (
        <g>
          <path d="M 62 36 Q 110 24 158 36 L 164 184 Q 110 198 56 184 Z" fill={dim} stroke={stroke} strokeWidth={3.2} />
          <path d="M 70 44 Q 110 34 150 44" {...common} strokeWidth={2} opacity={0.5} />
          {Array.from({ length: 7 }, (_, r) => (
            <g key={r} opacity={0.8}>
              {Array.from({ length: 4 + (r % 2) }, (_, c) => (
                <path key={c} d={`M ${78 + c * 15} ${58 + r * 16} l 9 0 l -2 8 l -5 0 M ${78 + c * 15} ${58 + r * 16} l 0 9`} {...common} strokeWidth={2.2} />
              ))}
            </g>
          ))}
          <path d="M 86 178 Q 110 168 136 178" {...common} strokeWidth={2.5} />
        </g>
      )}
      {kind === 'compass' && (
        <g>
          <circle cx={110} cy={110} r={70} fill={dim} stroke={stroke} strokeWidth={3.4} />
          <circle cx={110} cy={110} r={58} {...common} strokeWidth={2} opacity={0.6} />
          {Array.from({ length: 24 }, (_, i) => (
            <line key={i} x1={110} y1={44} x2={110} y2={i % 6 === 0 ? 30 : 38} stroke={stroke} strokeWidth={2} transform={`rotate(${i * 15} 110 110)`} opacity={0.75} />
          ))}
          <path d="M 110 42 L 124 110 L 110 178 L 96 110 Z" fill={fillSoft} stroke={stroke} strokeWidth={2.8} />
          <path d="M 42 110 L 110 96 L 178 110 L 110 124 Z" fill={dim} stroke={stroke} strokeWidth={2.8} />
          <path d="M 110 42 L 124 110 L 110 110 Z M 42 110 L 110 124 L 110 110 Z" fill={stroke} opacity={0.8} />
          <circle cx={110} cy={110} r={9} fill="#0a1322" stroke={stroke} strokeWidth={3} />
          <text x={110} y={22} textAnchor="middle" fill={stroke} fontFamily="Cinzel, serif" fontSize={18} fontWeight={700}>N</text>
        </g>
      )}
      {kind === 'skull' && (
        <g>
          <path d="M 110 36 C 68 36 48 68 50 104 C 52 129 66 140 76 150 L 80 178 L 140 178 L 144 150 C 154 140 168 129 170 104 C 172 68 152 36 110 36 Z" fill={dim} stroke={stroke} strokeWidth={3.2} />
          <ellipse cx={84} cy={104} rx={18} ry={22} fill={dim} stroke={stroke} strokeWidth={3} />
          <ellipse cx={136} cy={104} rx={18} ry={22} fill={dim} stroke={stroke} strokeWidth={3} />
          <path d="M 104 128 L 100 148 L 110 142 L 120 148 L 116 128" {...common} strokeWidth={2.8} />
          {[90, 102, 114, 126].map((x) => (
            <line key={x} x1={x} y1={166} x2={x} y2={184} {...common} strokeWidth={2.6} />
          ))}
          <path d="M 80 160 Q 110 152 140 160" {...common} strokeWidth={2} opacity={0.6} />
          <path d="M 82 72 Q 94 60 104 62 M 138 72 Q 126 60 116 62" {...common} strokeWidth={2.2} opacity={0.45} />
        </g>
      )}
      {kind === 'letter' && (
        <g>
          <rect x={38} y={62} width={144} height={102} rx={5} fill={dim} stroke={stroke} strokeWidth={3.2} />
          <path d="M 40 66 L 110 120 L 180 66" {...common} strokeWidth={3} />
          <path d="M 40 162 L 86 110 M 180 162 L 134 110" {...common} strokeWidth={2.2} opacity={0.6} />
          <circle cx={110} cy={122} r={19} fill="#8c2d2b" opacity={0.85} stroke={stroke} strokeWidth={2.5} />
          <circle cx={110} cy={122} r={12} {...common} strokeWidth={2} opacity={0.8} />
          <path d="M 104 116 l 12 12 m 0 -12 l -12 12" {...common} strokeWidth={2.4} />
          <path d="M 42 178 Q 110 168 178 178" {...common} strokeWidth={2} opacity={0.45} />
        </g>
      )}
      {kind === 'crown' && (
        <g>
          <path d="M 48 138 L 38 72 L 74 100 L 110 48 L 146 100 L 182 72 L 172 138 Z" fill={dim} stroke={stroke} strokeWidth={3.2} />
          <rect x={46} y={140} width={128} height={28} rx={7} fill={fillSoft} stroke={stroke} strokeWidth={3.2} />
          <circle cx={38} cy={68} r={7} fill={stroke} />
          <circle cx={110} cy={44} r={8} fill={stroke} />
          <circle cx={182} cy={68} r={7} fill={stroke} />
          <circle cx={110} cy={154} r={8} fill={stroke} opacity={0.85} />
          <circle cx={74} cy={154} r={5} fill={stroke} opacity={0.7} />
          <circle cx={146} cy={154} r={5} fill={stroke} opacity={0.7} />
          <path d="M 62 122 Q 110 132 158 122" {...common} strokeWidth={2.2} opacity={0.65} />
        </g>
      )}
      {kind === 'astrolabe' && (
        <g>
          <circle cx={110} cy={112} r={70} fill={dim} stroke={stroke} strokeWidth={3.2} />
          <circle cx={110} cy={112} r={52} {...common} strokeWidth={2.4} />
          <circle cx={110} cy={112} r={28} {...common} strokeWidth={2} opacity={0.7} />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={110} y1={42} x2={110} y2={i % 3 === 0 ? 58 : 50} {...common} strokeWidth={2.2} transform={`rotate(${i * 30} 110 112)`} />
          ))}
          <ellipse cx={110} cy={96} rx={56} ry={20} {...common} strokeWidth={2.2} opacity={0.8} />
          <ellipse cx={110} cy={112} rx={22} ry={58} {...common} strokeWidth={2.2} opacity={0.55} />
          <path d="M 110 32 L 110 106" {...common} strokeWidth={3.4} />
          <path d="M 110 42 L 96 72 L 110 66 L 124 72 Z" fill={stroke} opacity={0.85} />
          <circle cx={110} cy={112} r={7} fill="#0a1322" stroke={stroke} strokeWidth={2.5} />
          <circle cx={110} cy={44} r={10} fill="none" stroke={stroke} strokeWidth={3} />
        </g>
      )}
      {kind === 'sundial' && (
        <g>
          <ellipse cx={110} cy={146} rx={76} ry={32} fill={dim} stroke={stroke} strokeWidth={3.2} />
          <ellipse cx={110} cy={138} rx={62} ry={23} {...common} strokeWidth={2.2} opacity={0.65} />
          <path d="M 110 44 L 86 140 L 140 132 Z" fill={fillSoft} stroke={stroke} strokeWidth={3} />
          <path d="M 110 44 L 110 154" {...common} strokeWidth={2.4} opacity={0.7} />
          {Array.from({ length: 7 }, (_, i) => (
            <line key={i} x1={110} y1={138} x2={110 + Math.cos((i / 6) * Math.PI) * 60} y2={138 + Math.sin((i / 6) * Math.PI) * 22 * (i % 2 ? 1 : -1)} {...common} strokeWidth={1.8} opacity={0.45} />
          ))}
          <circle cx={110} cy={44} r={7} fill={stroke} />
        </g>
      )}
    </svg>
  );
};
