// src/home/ArcadeCabinet.tsx
//
// An arcade cabinet cut from the same paper as the confetti: a marquee with a
// gently arched top, an ink bezel holding the game's real screenshot, a deck
// angled toward the player with a stick and two buttons, and the body running
// down to a slate plinth and two feet. Every layer casts the page's small hard
// offset shadow onto the layer beneath it. All text comes from content.ts.

import React from 'react';
import { ArcadeGame } from './content';
import { useBadges } from '../context/BadgeContext';
import { Piece } from './PaperBits';
import { rng, STOCK } from './portrait';

const INK = '#1F1A6B';
/** A shadow cast by one paper layer onto another. */
const SH = 'rgba(16, 12, 64, 0.28)';
/** The cabinet's shadow on the stage. */
const STAGE_SH = 'rgba(5, 3, 26, 0.42)';

export interface CabinetLook {
  body: string;
  deck: string;
  marquee: string;
  ball: string;
  buttons: [string, string];
  /** A second drawing of the same machine: a squarer marquee and a ticket-style coin door. */
  variant?: 'arched' | 'square';
  /** Two bits of confetti resting on the marquee. */
  marqueeBits: [string, string];
  /** Degrees; the cabinet straightens to 0 when visited. */
  tilt: number;
  /** object-position for the screenshot. */
  focus: string;
  /** Confetti lying around the feet, in % of the cabinet box. */
  bits: { left: string; bottom: string; color: string; shape?: 'rect' | 'disc'; rotate: number; size: number }[];
}

// The drawing's coordinate box. Everything below is in these units.
export const CAB_W = 368;
export const CAB_H = 676;

// Silhouettes.
const MARQUEE = 'M6 96 V30 Q6 13 23 11.5 Q180 -1 337 11.5 Q354 13 354 30 V96 Z';
const MARQUEE_SQUARE = 'M6 96 V22 Q6 6 22 6 H338 Q354 6 354 22 V96 Z';
const DECK = 'M22 382 H338 L358 448 H2 Z';

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export const ArcadeCabinet: React.FC<{ game: ArcadeGame; look: CabinetLook }> = ({ game, look }) => {
  const { registerProjectButtonClick } = useBadges();
  const img = game.image;
  const square = look.variant === 'square';
  const marquee = square ? MARQUEE_SQUARE : MARQUEE;
  return (
    <a
      className="cf-cab"
      href={game.href}
      {...(game.external ? { target: '_blank', rel: 'noreferrer' } : {})}
      tabIndex={-1}
      aria-label={game.playLabel}
      onClick={() => registerProjectButtonClick(game.badgeId)}
      style={{ '--cf-cab-tilt': `${look.tilt}deg` } as React.CSSProperties}
    >
      <svg className="cf-cab-art" viewBox={`0 0 ${CAB_W} ${CAB_H}`} aria-hidden="true" focusable="false">
        {/* The whole cabinet's shadow on the stage. */}
        <g fill={STAGE_SH} transform="translate(6 7)">
          <path d={marquee} />
          <rect x="22" y="84" width="316" height="548" />
          <path d={DECK} />
          <rect x="2" y="447" width="356" height="18" />
          <rect x="14" y="628" width="332" height="20" />
          <rect x="44" y="647" width="40" height="13" />
          <rect x="276" y="647" width="40" height="13" />
        </g>

        {/* Feet and plinth. */}
        <rect x="44" y="647" width="40" height="13" fill={STOCK.slate} />
        <rect x="276" y="647" width="40" height="13" fill={STOCK.slate} />

        {/* Body. */}
        <rect x="22" y="84" width="316" height="548" fill={look.body} />

        {/* Ink bezel, and the screen opening keyline drawn in HTML on top. */}
        <rect x="38" y="116" width="284" height="250" fill={INK} />

        {/* The marquee casts its shadow onto the body. */}
        <rect x="29" y="96" width="309" height="8" fill={SH} />
        <path d={marquee} fill={look.marquee} />
        {/* Two pieces of confetti that landed on the marquee. */}
        <g transform="rotate(-24 34 30)">
          <rect x="27.5" y="27.2" width="15" height="8" fill={SH} />
          <rect x="26" y="25" width="15" height="8" fill={look.marqueeBits[0]} />
        </g>
        <circle cx="337.5" cy="80.6" r="5" fill={SH} />
        <circle cx="336" cy="78.4" r="5" fill={look.marqueeBits[1]} />

        {/* Deck: its shadow on the body, the angled top, the front lip. */}
        <rect x="9" y="465" width="329" height="9" fill={SH} />
        <path d={DECK} fill={look.deck} />
        <rect x="2" y="447" width="356" height="18" fill={look.deck} />
        <rect x="2" y="447" width="356" height="18" fill={SH} opacity="0.55" />

        {/* Stick: a washer, a stem and a ball. */}
        <ellipse cx="98" cy="423" rx="22" ry="7" fill={INK} />
        <g className="cf-cab-stick">
          <rect x="94.5" y="384" width="7" height="39" fill={INK} />
          <circle cx="100.5" cy="385" r="14.5" fill={SH} />
          <circle cx="98" cy="381.5" r="14.5" fill={look.ball} />
        </g>

        {/* Two buttons. */}
        <g className="cf-cab-btn cf-cab-btn--1">
          <circle cx="210" cy="422" r="13" fill={SH} transform="translate(2.5 3.5)" />
          <circle className="cf-cab-cap" cx="210" cy="422" r="13" fill={look.buttons[0]} />
        </g>
        <g className="cf-cab-btn cf-cab-btn--2">
          <circle cx="252" cy="414" r="13" fill={SH} transform="translate(2.5 3.5)" />
          <circle className="cf-cab-cap" cx="252" cy="414" r="13" fill={look.buttons[1]} />
        </g>

        {square ? (
          <>
            {/* Coin door: a wider recess, a plate with a long slot. */}
            <rect x="106" y="500" width="148" height="100" fill={SH} opacity="0.42" />
            <rect x="136.5" y="521" width="92" height="40" fill={SH} transform="translate(2.5 3.5)" />
            <rect x="134" y="519" width="92" height="40" fill={look.marquee} />
            <rect x="152" y="535.5" width="56" height="7" fill={STOCK.slate} />
          </>
        ) : (
          <>
            {/* Coin door: a shallow recess in the body, with one plate and its slot. */}
            <rect x="124" y="498" width="112" height="108" fill={SH} opacity="0.42" />
            <rect x="160.5" y="520" width="44" height="54" fill={SH} transform="translate(2.5 3.5)" />
            <rect x="158" y="518" width="44" height="54" fill={look.marquee} />
            <rect x="176.5" y="528" width="7" height="28" fill={STOCK.slate} />
          </>
        )}

        {/* Plinth on top of the body's foot. */}
        <rect x="14" y="628" width="332" height="20" fill={STOCK.slate} />
      </svg>

      <span className="cf-cab-title">{game.title}</span>

      <span
        className="cf-cab-screen"
        style={{ left: pct(54, CAB_W), top: pct(132, CAB_H), width: pct(252, CAB_W), height: pct(218, CAB_H) }}
      >
        <img
          src={img.src}
          alt={img.alt}
          width={img.width}
          height={img.height}
          loading="lazy"
          style={{ objectPosition: look.focus }}
        />
      </span>

      {look.bits.map((b, k) => (
        <span key={k} className="cf-cab-bit" style={{ left: b.left, bottom: b.bottom, width: b.size, height: b.size }}>
          <Piece color={b.color} shape={b.shape} rotate={b.rotate} />
        </span>
      ))}
    </a>
  );
};

/** An arcade token: a paper disc with a punched star. */
const Token: React.FC<{ x: number; y: number; r: number; color: string; rot: number }> = ({ x, y, r, color, rot }) => {
  const k = r / 30;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
      <circle cx="2.5" cy="3.5" r="30" fill={STAGE_SH} />
      <circle cx="0" cy="0" r="30" fill={color} />
      <circle cx="0" cy="0" r="22" fill="none" stroke={SH} strokeWidth="2.5" />
      <path
        d="M0 -13 l3.9 8 8.7 1.2 -6.3 6.1 1.5 8.7 -7.8 -4.1 -7.8 4.1 1.5 -8.7 -6.3 -6.1 8.7 -1.2 Z"
        fill={STOCK.white}
      />
    </g>
  );
};

/** The floor beside the cabinets: two tokens, a curl of streamer and some confetti. */
export const ArcadeFloor: React.FC<{ className?: string }> = ({ className }) => {
  const rand = rng(77);
  const colors = [STOCK.white, STOCK.cream, STOCK.blush, STOCK.coral, STOCK.sunflower, STOCK.sage, STOCK.sky, STOCK.lilac, STOCK.orange];
  const bits: React.ReactNode[] = [];
  const W = 460;
  const H = 300;
  for (let i = 0; i < 46; i++) {
    const x = 10 + rand() * (W - 20);
    // Most of it has settled near the floor; a little higher up.
    const y = H - 18 - Math.pow(rand(), 1.8) * (H - 40);
    const c = colors[Math.floor(rand() * colors.length)];
    const disc = rand() < 0.22;
    const s = 4 + rand() * 4;
    const rot = Math.round(rand() * 180);
    if (disc) {
      bits.push(
        <g key={i}>
          <circle cx={x + 1.2} cy={y + 2} r={s / 1.6} fill={STAGE_SH} />
          <circle cx={x} cy={y} r={s / 1.6} fill={c} />
        </g>,
      );
    } else {
      const w = s * (1.4 + rand() * 0.8);
      bits.push(
        <g key={i} transform={`rotate(${rot} ${x} ${y})`}>
          <rect x={x - w / 2 + 1.2} y={y - s / 2 + 2} width={w} height={s} fill={STAGE_SH} />
          <rect x={x - w / 2} y={y - s / 2} width={w} height={s} fill={c} />
        </g>,
      );
    }
  }
  const curl = 'M40 262 C70 236 104 250 96 270 C88 288 60 276 74 252 C88 228 136 230 160 254 C176 270 196 272 212 262';
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {bits}
      <path d={curl} fill="none" stroke={STAGE_SH} strokeWidth="6" transform="translate(2 3)" strokeLinecap="butt" />
      <path d={curl} fill="none" stroke={STOCK.lilac} strokeWidth="6" strokeLinecap="butt" />
      <Token x={300} y={250} r={30} color={STOCK.sunflower} rot={-12} />
      <Token x={372} y={268} r={20} color={STOCK.orange} rot={18} />
    </svg>
  );
};

export default ArcadeCabinet;
