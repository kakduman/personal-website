// src/home/ConfettiStage.tsx
//
// The canvas that covers the first screen. It reads the layout from the DOM
// (where the portrait slot is, where the tops of the name's letters are, where
// the directory's rule is), builds the confetti portrait from the photo, and
// runs the engine: intro, pointer wind, the Celebrate burst.

import React, { useEffect, useRef } from 'react';
import { useBadges } from '../context/BadgeContext';
import { ConfettiEngine, FloorBand, Layout, Ledge } from './engine';
import { buildPortrait, CROP_CLOSE, CROP_WIDE } from './portrait';
import { person } from './content';

export const SPILL = 44; // px the canvas reaches below the first screen

interface Props {
  heroRef: React.RefObject<HTMLElement>;
  slotRef: React.RefObject<HTMLElement>;
  nameRef: React.RefObject<HTMLElement>;
  ruleRef: React.RefObject<HTMLElement>;
}

/**
 * Places where paper can come to rest on the name, found by drawing the text
 * offscreen: flat stretches of letter tops, the floor of a counter (a piece
 * sitting in the bowl of an "o"), and the sides of stems, for a few pieces
 * that lean against a letter. Specials come first, then tops spread evenly.
 */
function findLedges(
  hero: DOMRect,
  name: HTMLElement,
  rule: HTMLElement | null,
  slot: DOMRect,
  want: number,
): Ledge[] {
  const lines = Array.from(name.querySelectorAll<HTMLElement>('.cf-name-line'));
  const tops: Ledge[] = [];
  const leans: Ledge[] = [];
  const bowls: Ledge[] = [];
  // The canvas must sit in the document so that it picks up the name's
  // font-variation-settings (the low optical size); Chrome applies the canvas
  // element's own computed variation settings to its text.
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    cv.remove();
    return [];
  }
  lines.forEach((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const text = el.textContent || '';
    cv.style.fontVariationSettings = cs.fontVariationSettings;
    cv.style.fontOpticalSizing = cs.fontOpticalSizing;
    ctx.font = font;
    const m0 = ctx.measureText(text);
    const asc = m0.fontBoundingBoxAscent || fs * 0.9;
    const desc = m0.fontBoundingBoxDescent || fs * 0.25;
    const w = Math.ceil(r.width) + 8;
    const h = Math.ceil(asc + desc) + 8;
    cv.width = w;
    cv.height = h;
    // Resizing resets the context.
    ctx.font = font;
    const c2 = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ('letterSpacing' in c2) c2.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#000';
    ctx.clearRect(0, 0, w, h);
    ctx.fillText(text, 0, asc);
    const data = ctx.getImageData(0, 0, w, h).data;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 140;
    const ox = r.left - hero.left;
    // The line box is shorter than the font's content area (tight leading), so
    // the glyphs sit centred in it: shift the canvas by the half-leading.
    const oy = r.top - hero.top + (r.height - (asc + desc)) / 2;
    const beside = slot.top < r.bottom && slot.left > r.left + 40;
    const clear = (gx: number) => !(beside && gx > slot.left - hero.left - 14);

    // Tops.
    const top = new Float32Array(w).fill(-1);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {
        if (on(x, y)) {
          top[x] = y;
          break;
        }
      }
    }
    let lastX = -1e9;
    for (let x = 4; x < w - 4; x += 2) {
      const a = top[x - 4];
      const b = top[x];
      const c = top[x + 4];
      if (a < 0 || b < 0 || c < 0) continue;
      if (Math.abs(a - c) > 2.5 || b > Math.min(a, c) + 1.2) continue;
      if (!clear(ox + x) || x - lastX < fs * 0.16) continue;
      lastX = x;
      tops.push({ x: ox + x, y: oy + b, slope: (c - a) / 8 });
    }

    // Bowls: below a top edge, a run of empty pixels, then a floor (a counter).
    const xh = asc - fs * 0.36; // around the x-height middle
    let runStart = -1;
    for (let x = 0; x <= w; x++) {
      // Empty at mid x-height, with ink above and below in this column.
      let inside = false;
      if (x < w && !on(x, Math.round(xh))) {
        let up = false;
        let down = false;
        for (let y = Math.round(xh); y > asc - fs * 0.62; y--) if (on(x, y)) up = true;
        for (let y = Math.round(xh); y < asc; y++) if (on(x, y)) down = true;
        inside = up && down;
      }
      if (inside && runStart < 0) runStart = x;
      if (!inside && runStart >= 0) {
        const mid = Math.round((runStart + x) / 2);
        if (x - runStart > fs * 0.12 && clear(ox + mid)) {
          let y = Math.round(xh);
          while (y < h && !on(mid, y)) y++;
          bowls.push({ x: ox + mid, y: oy + y, slope: 0 });
        }
        runStart = -1;
      }
    }

    // Stem sides just above the baseline serifs, with room for a piece to lean.
    const row = Math.round(asc - fs * 0.14);
    const base = oy + asc - fs * 0.02;
    for (let x = 1; x < w - 1; x++) {
      const now = on(x, row);
      const before = on(x - 1, row);
      if (now === before) continue;
      // Room: at least 10px of empty space on the open side.
      let room = 0;
      const dir = now ? -1 : 1;
      for (let k = 1; k < 30; k++) {
        if (on(x + dir * k - (now ? 0 : 1), row)) break;
        room++;
      }
      if (room < 12 || !clear(ox + x)) continue;
      leans.push({ x: ox + x, y: base, slope: 0, lean: now ? 1 : -1 });
    }
  });

  cv.remove();
  // Spread the choices: a few leans, two bowls, then tops evenly along the name.
  const pick = <T,>(arr: T[], n: number) => {
    if (arr.length <= n) return arr.slice();
    const out: T[] = [];
    for (let k = 0; k < n; k++) out.push(arr[Math.floor(((k + 0.5) / n) * arr.length)]);
    return out;
  };
  const nLean = want > 40 ? 5 : 2;
  const special = pick(leans, nLean).concat(pick(bowls, 2));
  const rest: Ledge[] = [];
  if (rule) {
    const rr = rule.getBoundingClientRect();
    const span = slot.left > rr.left + 40 ? Math.min(rr.width, slot.left - rr.left - 20) : rr.width;
    for (let k = 0; k < 7; k++) {
      const x = rr.left - hero.left + ((k + 0.3 + (k % 3) * 0.2) / 7) * span;
      rest.push({ x, y: rr.top - hero.top, slope: 0 });
    }
  }
  return special.concat(rest, pick(tops, Math.max(0, want - special.length - rest.length)));
}

const ConfettiStage: React.FC<Props> = ({ heroRef, slotRef, nameRef, ruleRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ConfettiEngine | null>(null);
  const downRef = useRef<{ x: number; y: number } | null>(null);
  const { celebrateCount } = useBadges();
  const prevCount = useRef(celebrateCount);

  useEffect(() => {
    let cancelled = false;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let onScreen = true;
    let raf = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const measure = (): Layout | null => {
      const hero = heroRef.current;
      const slot = slotRef.current;
      if (!hero || !slot) return null;
      const hr = hero.getBoundingClientRect();
      const sr = slot.getBoundingClientRect();
      const small = hr.width < 900;
      const slotRel = { x: sr.left - hr.left, y: sr.top - hr.top, w: sr.width, h: sr.height };
      const heroH = hr.height;
      const floors: FloorBand[] = small
        ? [
            { x0: slotRel.x - 6, x1: slotRel.x + slotRel.w + 6, y: slotRel.y + slotRel.h + 12, spill: false, weight: 0.7, depthK: 1.9 },
            { x0: 0, x1: hr.width, y: heroH, spill: true, weight: 0.38 },
          ]
        : [
            { x0: 0, x1: hr.width, y: heroH, spill: true, weight: 0.62 },
            { x0: slotRel.x - 30, x1: Math.min(hr.width, slotRel.x + slotRel.w + 30), y: heroH, spill: true, weight: 0.38 },
          ];
      const ledges = nameRef.current ? findLedges(hr, nameRef.current, ruleRef.current, sr, small ? 28 : 70) : [];
      const viewH = Math.min(heroH, window.innerHeight);
      return { w: hr.width, h: heroH + SPILL, heroH, viewH, slot: slotRel, floors, ledges, small };
    };

    const img = new Image();
    img.decoding = 'async';
    img.src = person.photo;
    const ready = Promise.all([
      new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('photo failed'));
      }),
      document.fonts ? document.fonts.ready.then(() => undefined) : Promise.resolve(),
    ]);

    ready
      .then(() => {
        if (cancelled || !canvasRef.current) return;
        const layout = measure();
        if (!layout) return;
        const small = layout.small;
        const phone = layout.slot.w < 460;
        const budget = phone ? 9600 : 18500;
        const specs = buildPortrait(img, budget, small ? CROP_CLOSE : CROP_WIDE, phone);
        const engine = new ConfettiEngine(canvasRef.current, {
          specs,
          floorCount: layout.slot.w < 460 ? 720 : 1500,
          letterCount: small ? 28 : 70,
          letterScale: small ? 0.7 : 1,
          reduced,
          noGL: /[?&]nogl=1/.test(window.location.search),
        });
        const slow = /[?&]cfslow=(\d+)/.exec(window.location.search);
        if (slow) engine.slowMs = +slow[1];
        engineRef.current = engine;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        engine.setLayout(layout, dpr);
        engine.run(onScreen && !document.hidden);
        (window as any).__cfStart = performance.now();

        let lastW = layout.w;
        let lastH = layout.heroH;
        ro = new ResizeObserver(() => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            const l = measure();
            if (!l || (Math.abs(l.w - lastW) < 1 && Math.abs(l.heroH - lastH) < 1)) return;
            lastW = l.w;
            lastH = l.heroH;
            engine.setLayout(l, Math.min(2, window.devicePixelRatio || 1));
          });
        });
        if (heroRef.current) ro.observe(heroRef.current);
      })
      .catch(() => {
        /* No photo: the stage stays a plain indigo ground; the text is all there. */
      });

    const sync = () => {
      const e = engineRef.current;
      if (e) e.run(onScreen && !document.hidden);
    };
    if (heroRef.current) {
      io = new IntersectionObserver(
        (entries) => {
          onScreen = entries[0].isIntersecting;
          sync();
        },
        { rootMargin: `0px 0px ${SPILL}px 0px` },
      );
      io.observe(heroRef.current);
    }
    document.addEventListener('visibilitychange', sync);

    const rel = (cx: number, cy: number) => {
      const hero = heroRef.current;
      if (!hero) return null;
      const r = hero.getBoundingClientRect();
      const x = cx - r.left;
      const y = cy - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height + SPILL) return null;
      return { x, y };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const p = rel(e.clientX, e.clientY);
      if (p && engineRef.current) engineRef.current.pointer(p.x, p.y, e.timeStamp);
    };
    const onDown = (e: PointerEvent) => {
      downRef.current = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch') {
        const t = e.target as HTMLElement | null;
        if (t && t.closest('a,button')) return;
        const p = rel(e.clientX, e.clientY);
        if (p && engineRef.current) engineRef.current.puff(p.x, p.y);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      if (engineRef.current) engineRef.current.destroy();
      engineRef.current = null;
    };
  }, [heroRef, slotRef, nameRef, ruleRef]);

  // Celebrate: the whole portrait explodes from its centre and re-forms.
  useEffect(() => {
    if (celebrateCount <= prevCount.current) {
      prevCount.current = celebrateCount;
      return;
    }
    prevCount.current = celebrateCount;
    const e = engineRef.current;
    const hero = heroRef.current;
    if (!e || !hero) return;
    e.celebrate();
  }, [celebrateCount, heroRef]);

  return (
    <canvas
      ref={canvasRef}
      className="cf-canvas"
      aria-hidden="true"
      style={{ height: `calc(100% + ${SPILL}px)` }}
    />
  );
};

export default ConfettiStage;
