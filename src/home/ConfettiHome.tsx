// src/home/ConfettiHome.tsx
//
// Draft F, "Confetti": on a deep indigo stage, thousands of paper confetti
// pieces are fired up and settle into a portrait of Koray holding a hen,
// beside his name in big Bodoni Moda. All visible text comes verbatim from
// content.ts (the owner's approved copy).

import React, { useEffect, useId, useRef, useState } from 'react';
import BadgeOverlay from '../components/BadgeOverlay/BadgeOverlay';
import BadgeStats from '../components/BadgeStats/BadgeStats';
import CelebrateButton from './CelebrateButton';
import { useBadges } from '../context/BadgeContext';
import { useSectionObserver } from '../hooks/useSectionObserver';
import {
  about,
  arcade,
  ApprovedLink,
  ApprovedProject,
  experiences,
  featured,
  footer,
  others,
  othersLabel,
  person,
  projectsHeading,
} from './content';
import ArcadeCabinet, { ArcadeFloor, CabinetLook } from './ArcadeCabinet';
import ConfettiStage from './ConfettiStage';
import { FooterScatter, Piece, Trophy } from './PaperBits';
import { STOCK, STOCK_LIST } from './portrait';
import './confetti.css';

const STAGE = '#1F1A6B';

/** Each featured project's own paper colour (marker and link underline). */
const PROJECT_COLOR: Record<string, string> = {
  csroom: STOCK.sage,
  'sf-trace': STOCK.coral,
  birdflop: STOCK.orange,
};

const OutLink: React.FC<{ link: ApprovedLink; color?: string }> = ({ link, color }) => {
  const { registerProjectButtonClick } = useBadges();
  return (
    <a
      className="cf-link"
      href={link.href}
      target="_blank"
      rel="noreferrer"
      style={color ? ({ '--cf-u': color } as React.CSSProperties) : undefined}
      onClick={() => registerProjectButtonClick(link.badgeId)}
    >
      {link.label}
    </a>
  );
};

const ExtLink: React.FC<{ href: string; color: string; children: React.ReactNode }> = ({ href, color, children }) => (
  <a className="cf-link" href={href} target="_blank" rel="noreferrer" style={{ '--cf-u': color } as React.CSSProperties}>
    {children}
  </a>
);

/* ---------- First screen ---------- */

const Hero: React.FC = () => {
  const heroRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const ruleRef = useRef<HTMLUListElement>(null);
  const [first, last] = person.name.split(' ');

  return (
    <header id="hero-section" className="cf-hero" ref={heroRef}>
      <ConfettiStage heroRef={heroRef} slotRef={slotRef} nameRef={nameRef} ruleRef={ruleRef} />
      <div className="cf-hero-grid">
        <h1 className="cf-name" ref={nameRef}>
          <span className="cf-name-line">{first}</span> <span className="cf-name-line">{last}</span>
        </h1>
        <div
          className="cf-slot"
          ref={slotRef}
          role="img"
          aria-label="Portrait of Koray Akduman holding a hen, made of paper confetti"
        />
        <div className="cf-hero-rest">
          <p className="cf-descriptor">{person.role}</p>
          <nav className="cf-dir" aria-labelledby="cf-dir-heading">
            <h2 className="cf-dir-heading" id="cf-dir-heading">
              {projectsHeading}
            </h2>
            <ul ref={ruleRef}>
              {featured.map((p) => (
                <li key={p.id}>
                  <a
                    className="cf-dir-row"
                    href={`#cf-p-${p.id}`}
                    style={{ '--cf-u': PROJECT_COLOR[p.id] } as React.CSSProperties}
                  >
                    <span className="cf-dir-name">{p.title}</span>
                    <span className="cf-dir-blurb">{p.blurb}</span>
                  </a>
                </li>
              ))}
              <li>
                <a className="cf-dir-row" href="#arcade" style={{ '--cf-u': STOCK.sunflower } as React.CSSProperties}>
                  <span className="cf-dir-name">{arcade.heading}</span>
                </a>
              </li>
              <li>
                <a className="cf-dir-row" href="#cf-everything" style={{ '--cf-u': STOCK.lilac } as React.CSSProperties}>
                  <span className="cf-dir-name">{othersLabel}</span>
                </a>
              </li>
            </ul>
          </nav>
          <div className="cf-hero-foot">
            <p className="cf-hero-links">
              <ExtLink href={person.linkedin} color={STOCK.sky}>
                LinkedIn
              </ExtLink>
              <ExtLink href={person.github} color={STOCK.sunflower}>
                GitHub
              </ExtLink>
            </p>
            <CelebrateButton className="cf-disc" colors={STOCK_LIST}>
              {about.celebrate}
            </CelebrateButton>
          </div>
        </div>
      </div>
    </header>
  );
};

/* ---------- About ---------- */

const Zeugma: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const tipId = useId().replace(/[^a-zA-Z0-9]/g, '');

  const show = () => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const noteW = Math.min(340, vw - 32);
      const overflow = rect.left + noteW - (vw - 16);
      setShift(overflow > 0 ? -overflow : 0);
    }
    setOpen(true);
  };
  const hide = () => setOpen(false);

  return (
    <span className="cf-zeugma-wrap" ref={ref}>
      <button
        type="button"
        className="cf-zeugma"
        aria-expanded={open}
        aria-describedby={`cf-tip-${tipId}`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={show}
        onKeyDown={(e) => {
          if (e.key === 'Escape') hide();
        }}
      >
        {about.zeugmaLinked}
      </button>
      <span
        className="cf-note"
        id={`cf-tip-${tipId}`}
        role="tooltip"
        hidden={!open}
        style={{ transform: `translateX(${shift}px) rotate(-1deg)` }}
      >
        <strong className="cf-note-title">{about.zeugmaTipTitle}</strong>
        <span className="cf-note-body">{about.zeugmaTipBody}</span>
      </span>
    </span>
  );
};

/** The real photo, plainly framed. If it fails to load, the frame goes away. */
const AboutPhoto: React.FC = () => {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <figure className="cf-photo">
      <img
        src={person.photo}
        alt={person.photoAlt}
        width={1592}
        height={2048}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </figure>
  );
};

const About: React.FC = () => (
  <section id="about-section" className="cf-section cf-about" aria-labelledby="cf-about-title">
    <h2 className="cf-h2" id="cf-about-title">
      <Piece color={STOCK.sunflower} rotate={-22} />
      {about.heading}
    </h2>
    <div className="cf-about-grid">
      <div className="cf-about-text">
        <p className="cf-about-para">
          {about.beforeBirdflopLink}
          <a className="cf-link" href={about.birdflopLink.href} style={{ '--cf-u': STOCK.orange } as React.CSSProperties}>
            {about.birdflopLink.label}
          </a>
          {about.afterBirdflopLink}
          <Zeugma />
          {about.afterZeugma}
        </p>
        <p className="cf-eggs">{about.easterEggs}</p>
        <div className="cf-actions">
          <a className="cf-link cf-link--big" href="#projects-section" style={{ '--cf-u': STOCK.coral } as React.CSSProperties}>
            {about.viewProjects}
          </a>
          <CelebrateButton className="cf-disc cf-disc--ink" colors={STOCK_LIST}>
            {about.celebrate}
          </CelebrateButton>
        </div>
      </div>
      <AboutPhoto />
    </div>
  </section>
);

/* ---------- Experience ---------- */

const Experience: React.FC = () => (
  <section id="experience-section" className="cf-section cf-exp" aria-label="Experience">
    <Piece color={STOCK.sky} rotate={-30} />
    <ol className="cf-exp-list">
      {experiences.map((e) => (
        <li key={e.title + e.duration} className="cf-exp-item">
          <span className="cf-exp-when">{e.duration}</span>
          <h3 className="cf-exp-title">{e.title}</h3>
          <p className="cf-exp-company">{e.company}</p>
          {e.detail && <p className="cf-exp-detail">{e.detail}</p>}
        </li>
      ))}
    </ol>
  </section>
);

/* ---------- Projects ---------- */

/** How each screenshot lies on the table: tilt, width, and the confetti resting on it. */
interface PrintLook {
  tilt: number;
  width: number;
  bits: { at: React.CSSProperties; color: string; shape?: 'rect' | 'disc'; rotate: number; size: number }[];
}

const PRINT_LOOK: Record<string, PrintLook> = {
  csroom: {
    tilt: -2.2,
    width: 540,
    bits: [
      { at: { top: -12, right: 28 }, color: STOCK.sunflower, rotate: 24, size: 38 },
      { at: { top: 6, right: -14 }, color: STOCK.coral, shape: 'disc', rotate: 0, size: 30 },
      { at: { bottom: -10, left: 64 }, color: STOCK.sky, rotate: -12, size: 34 },
    ],
  },
  'sf-trace': {
    tilt: 1.8,
    width: 500,
    bits: [
      { at: { top: -14, left: 22 }, color: STOCK.lilac, rotate: -30, size: 36 },
      { at: { bottom: -12, right: 40 }, color: STOCK.green, rotate: 8, size: 34 },
    ],
  },
  birdflop: {
    tilt: -2.4,
    width: 520,
    bits: [
      { at: { top: -13, right: 60 }, color: STOCK.sky, rotate: 14, size: 36 },
      { at: { top: 30, left: -14 }, color: STOCK.coral, rotate: -64, size: 34 },
      { at: { bottom: -11, left: 140 }, color: STOCK.cream, shape: 'disc', rotate: 0, size: 30 },
    ],
  },
};

const Print: React.FC<{ project: ApprovedProject }> = ({ project: p }) => {
  const { registerProjectButtonClick } = useBadges();
  const look = PRINT_LOOK[p.id];
  const img = p.image;
  const link = p.links[0];
  if (!look || !img || !link) return null;
  return (
    <a
      className="cf-print"
      href={link.href}
      target="_blank"
      rel="noreferrer"
      onClick={() => registerProjectButtonClick(link.badgeId)}
      style={{ '--cf-tilt': `${look.tilt}deg`, '--cf-print-w': `${look.width}px` } as React.CSSProperties}
    >
      <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" />
      {look.bits.map((b, k) => (
        <span key={k} className="cf-print-bit" style={{ ...b.at, width: b.size, height: b.size }}>
          <Piece color={b.color} shape={b.shape} rotate={b.rotate} />
        </span>
      ))}
    </a>
  );
};

const Featured: React.FC<{ project: ApprovedProject; i: number }> = ({ project: p, i }) => {
  const color = PROJECT_COLOR[p.id] || STOCK.sunflower;
  return (
    <article className="cf-feature" id={`cf-p-${p.id}`} aria-labelledby={`cf-p-${p.id}-title`}>
      <div className="cf-feature-head">
        <Piece color={color} shape={i === 1 ? 'disc' : 'rect'} rotate={[-24, 0, 16, -8][i % 4]} className="cf-piece--big" />
        <h3 className="cf-feature-name" id={`cf-p-${p.id}-title`}>
          {p.title}
        </h3>
        <p className="cf-when">{p.date}</p>
      </div>
      <p className="cf-feature-blurb">{p.blurb}</p>
      <div className="cf-feature-print">
        <Print project={p} />
      </div>
      <div className="cf-feature-body">
        <p className="cf-feature-text">
          {p.body}
          {p.bodyCredit && (
            <>
              {' '}
              {p.bodyCredit.before}
              <a className="cf-link" href={p.bodyCredit.link.href} target="_blank" rel="noreferrer" style={{ '--cf-u': STOCK.orange } as React.CSSProperties}>
                {p.bodyCredit.link.label}
              </a>
              {p.bodyCredit.after}
            </>
          )}
        </p>
        <p className="cf-feature-links">
          {p.links.map((l) => (
            <OutLink key={l.badgeId} link={l} color={color} />
          ))}
        </p>
      </div>
    </article>
  );
};

const Others: React.FC = () => (
  <section className="cf-section cf-everything" id="cf-everything" aria-labelledby="cf-everything-title">
    <h2 className="cf-h3" id="cf-everything-title">
      <Piece color={STOCK.lilac} shape="disc" />
      {othersLabel}
    </h2>
    <ul className="cf-table">
      {others.map((p) => (
        <li key={p.id} className="cf-row">
          <span className="cf-row-year">{p.date}</span>
          <span className="cf-row-name">{p.title}</span>
          <span className="cf-row-what">
            <span className="cf-row-blurb">{p.blurb}</span>
            <span className="cf-row-body">{p.body}</span>
          </span>
          <span className="cf-row-links">
            {p.links.map((l) => (
              <OutLink key={l.badgeId} link={l} color={STOCK.sunflower} />
            ))}
          </span>
        </li>
      ))}
    </ul>
  </section>
);

const Projects: React.FC = () => (
  <section id="projects-section" className="cf-section cf-projects" aria-labelledby="cf-projects-title">
    <h2 className="cf-h2" id="cf-projects-title">
      <Piece color={STOCK.coral} rotate={12} />
      {projectsHeading}
    </h2>
    {featured.map((p, i) => (
      <Featured key={p.id} project={p} i={i} />
    ))}
  </section>
);

/* ---------- Arcade ---------- */

/** Each cabinet's paper, tilt, screenshot framing and the confetti at its feet. */
const CABINET_LOOK: Record<string, CabinetLook> = {
  'pecking-order': {
    body: STOCK.sky,
    deck: STOCK.sunflower,
    marquee: STOCK.cream,
    ball: STOCK.coral,
    buttons: [STOCK.coral, STOCK.cream],
    marqueeBits: [STOCK.sky, STOCK.coral],
    tilt: -1.6,
    focus: '50% 0%',
    bits: [
      { left: '-6%', bottom: '-1%', color: STOCK.sunflower, rotate: 28, size: 30 },
      { left: '30%', bottom: '-4%', color: STOCK.coral, shape: 'disc', rotate: 0, size: 22 },
      { left: '88%', bottom: '-3%', color: STOCK.cream, rotate: -40, size: 28 },
    ],
  },
  'poppy-post': {
    body: STOCK.coral,
    deck: STOCK.cream,
    marquee: STOCK.white,
    ball: STOCK.green,
    buttons: [STOCK.green, STOCK.sunflower],
    marqueeBits: [STOCK.coral, STOCK.green],
    tilt: 1.2,
    focus: '52% 50%',
    bits: [
      { left: '-4%', bottom: '-3%', color: STOCK.sky, rotate: -18, size: 28 },
      { left: '62%', bottom: '-4%', color: STOCK.white, rotate: 64, size: 26 },
      { left: '96%', bottom: '1%', color: STOCK.sunflower, shape: 'disc', rotate: 0, size: 22 },
    ],
  },
};

CABINET_LOOK.interchange = {
  body: STOCK.sage,
  deck: STOCK.lilac,
  marquee: STOCK.cream,
  ball: STOCK.sunflower,
  buttons: [STOCK.coral, STOCK.sunflower],
  marqueeBits: [STOCK.coral, STOCK.sky],
  variant: 'square',
  tilt: -0.8,
  focus: '45% 50%',
  bits: [
    { left: '-5%', bottom: '-2%', color: STOCK.lilac, rotate: 52, size: 28 },
    { left: '40%', bottom: '-4%', color: STOCK.sunflower, rotate: -8, size: 26 },
    { left: '92%', bottom: '-2%', color: STOCK.coral, shape: 'disc', rotate: 0, size: 22 },
  ],
};

CABINET_LOOK.outside = {
  body: STOCK.sunflower,
  deck: STOCK.sky,
  marquee: STOCK.white,
  ball: STOCK.coral,
  buttons: [STOCK.green, STOCK.coral],
  marqueeBits: [STOCK.lilac, STOCK.sunflower],
  tilt: 1.5,
  focus: '50% 50%',
  bits: [
    { left: '-5%', bottom: '-3%', color: STOCK.coral, rotate: 34, size: 26 },
    { left: '54%', bottom: '-4%', color: STOCK.sky, shape: 'disc', rotate: 0, size: 22 },
    { left: '90%', bottom: '-2%', color: STOCK.lilac, rotate: -30, size: 28 },
  ],
};

const ArcadeGameCard: React.FC<{ game: (typeof arcade.games)[number] }> = ({ game }) => {
  const { registerProjectButtonClick } = useBadges();
  const look = CABINET_LOOK[game.id];
  if (!look) return null;
  return (
    <div className="cf-game">
      <ArcadeCabinet game={game} look={look} />
      <div className="cf-game-text">
        <p className="cf-game-blurb">{game.blurb}</p>
        <p className="cf-game-play">
          <a
            className="cf-link"
            href={game.href}
            {...(game.external ? { target: '_blank', rel: 'noreferrer' } : {})}
            style={{ '--cf-u': look.body } as React.CSSProperties}
            onClick={() => registerProjectButtonClick(game.badgeId)}
          >
            {game.playLabel}
          </a>
        </p>
      </div>
    </div>
  );
};

const Arcade: React.FC = () => (
  <section id="arcade" className="cf-arcade" aria-labelledby="cf-arcade-title">
    <FooterScatter seed={58} count={170} className="cf-arcade-seam" />
    <FooterScatter seed={83} count={170} className="cf-arcade-seam cf-arcade-seam--bottom" fromBottom />
    <h2 className="cf-h2" id="cf-arcade-title">
      <Piece color={STOCK.sunflower} rotate={-14} />
      {arcade.heading}
    </h2>
    <div className="cf-arcade-row">
      {arcade.games.map((g) => (
        <ArcadeGameCard key={g.id} game={g} />
      ))}
      <ArcadeFloor className="cf-arcade-floor" />
    </div>
  </section>
);

/* ---------- Footer ---------- */

const Footer: React.FC = () => (
  <footer id="footer-section" className="cf-footer">
    <FooterScatter />
    <div className="cf-footer-inner">
      <div className="cf-trophy-row">
        <Trophy />
        <p className="cf-trophy-line">{footer.trophy}</p>
      </div>
      <p className="cf-hero-links cf-footer-links">
        <ExtLink href={person.linkedin} color={STOCK.sky}>
          LinkedIn
        </ExtLink>
        <ExtLink href={person.github} color={STOCK.sunflower}>
          GitHub
        </ExtLink>
      </p>
    </div>
  </footer>
);

/* ---------- Page ---------- */

const ConfettiHome: React.FC = () => {
  useSectionObserver('hero-section');
  useSectionObserver('about-section');
  useSectionObserver('projects-section', 0.02);
  useSectionObserver('experience-section', 0.08);
  useSectionObserver('footer-section');

  useEffect(() => {
    const prev = document.body.style.background;
    document.body.style.background = STAGE;
    return () => {
      document.body.style.background = prev;
    };
  }, []);

  return (
    <div className="cf-root">
      <BadgeOverlay />
      <BadgeStats />
      <Hero />
      <main className="cf-paper">
        <About />
        <Experience />
        <Projects />
        <Arcade />
        <Others />
      </main>
      <Footer />
    </div>
  );
};

export default ConfettiHome;
