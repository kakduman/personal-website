// src/home/PaperBits.tsx
//
// Small static pieces of paper in SVG: the marker beside each heading, the
// last scatter of confetti on the footer, and the trophy made of paper shapes.

import React from 'react';
import { rng, STOCK } from './portrait';

const SHADOW = 'rgba(16, 12, 64, 0.28)';

/** One confetti piece: a little rotated rectangle or a disc, with its shadow. */
export const Piece: React.FC<{ color: string; shape?: 'rect' | 'disc'; rotate?: number; className?: string }> = ({
  color,
  shape = 'rect',
  rotate = -18,
  className,
}) => (
  <svg className={`cf-piece ${className ?? ''}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {shape === 'disc' ? (
      <>
        <ellipse cx="13" cy="14.2" rx="7" ry="7" fill={SHADOW} />
        <ellipse cx="12" cy="12.5" rx="7" ry="7" fill={color} />
      </>
    ) : (
      <>
        <rect x="4" y="8.6" width="16" height="9" fill={SHADOW} transform={`rotate(${rotate} 13 13.6)`} />
        <rect x="3" y="7" width="16" height="9" fill={color} transform={`rotate(${rotate} 11 11.5)`} />
      </>
    )}
  </svg>
);

const scatterColors = [
  STOCK.white,
  STOCK.cream,
  STOCK.blush,
  STOCK.coral,
  STOCK.orange,
  STOCK.sunflower,
  STOCK.sage,
  STOCK.green,
  STOCK.sky,
  STOCK.blue,
  STOCK.lilac,
];

/**
 * A drift of confetti at rest along a seam (drawn once): denser at the very top
 * edge, thinning downward. Used where the paper meets the stage.
 */
export const FooterScatter: React.FC<{ seed?: number; count?: number; className?: string; fromBottom?: boolean }> = ({
  seed = 31,
  count = 150,
  className = 'cf-foot-scatter',
  fromBottom = false,
}) => {
  const rand = rng(seed);
  const items: React.ReactNode[] = [];
  const W = 1600;
  const H = 120;
  for (let i = 0; i < count; i++) {
    const x = rand() * W;
    const d = 6 + Math.pow(rand(), 2.4) * (H - 12);
    // fromBottom: the same drift lying along a lower edge, thinning upward.
    const y = fromBottom ? H - d : d;
    const c = scatterColors[Math.floor(rand() * scatterColors.length)];
    const rot = Math.round(rand() * 180);
    const disc = rand() < 0.2;
    const s = 3 + rand() * 4;
    const ar = disc ? 1 : 1.3 + rand() * 0.9;
    const w = s * ar;
    if (disc) {
      items.push(
        <g key={i}>
          <circle cx={x + 1} cy={y + 1.8} r={s / 1.6} fill="rgba(5,3,26,0.35)" />
          <circle cx={x} cy={y} r={s / 1.6} fill={c} />
        </g>,
      );
    } else {
      items.push(
        <g key={i} transform={`rotate(${rot} ${x} ${y})`}>
          <rect x={x - w / 2 + 1} y={y - s / 2 + 1.8} width={w} height={s} fill="rgba(5,3,26,0.35)" />
          <rect x={x - w / 2} y={y - s / 2} width={w} height={s} fill={c} />
        </g>,
      );
    }
  }
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={fromBottom ? 'xMidYMax slice' : 'xMidYMin slice'} aria-hidden="true" focusable="false">
      {items}
    </svg>
  );
};

/** A small trophy assembled from paper shapes. */
export const Trophy: React.FC = () => (
  <svg className="cf-trophy" viewBox="0 0 64 72" aria-hidden="true" focusable="false">
    <g fill="rgba(5,3,26,0.4)" transform="translate(1.6 2.4)">
      <path d="M16 6 H48 L45 30 Q32 42 19 30 Z" />
      <rect x="28" y="38" width="8" height="12" />
      <rect x="18" y="50" width="28" height="7" />
      <rect x="14" y="57" width="36" height="8" />
    </g>
    {/* Handles: two curled ribbons. */}
    <path d="M17 11 C5 9 5 25 19 26" fill="none" stroke={STOCK.orange} strokeWidth="4.5" />
    <path d="M47 11 C59 9 59 25 45 26" fill="none" stroke={STOCK.orange} strokeWidth="4.5" />
    {/* Cup. */}
    <path d="M16 6 H48 L45 30 Q32 42 19 30 Z" fill={STOCK.sunflower} />
    <path d="M22 9 L26 9 L24.5 27 L21.5 25 Z" fill={STOCK.white} opacity="0.85" />
    {/* Stem and base: stacked paper. */}
    <rect x="28" y="38" width="8" height="12" fill={STOCK.coral} />
    <rect x="18" y="50" width="28" height="7" fill={STOCK.cream} transform="rotate(-2 32 53)" />
    <rect x="14" y="57" width="36" height="8" fill={STOCK.blue} transform="rotate(1.5 32 61)" />
    {/* A star punched from blush paper. */}
    <path
      d="M32 12 l2.6 5.3 5.8 .8 -4.2 4.1 1 5.8 -5.2 -2.7 -5.2 2.7 1 -5.8 -4.2 -4.1 5.8 -.8 Z"
      fill={STOCK.white}
    />
  </svg>
);
