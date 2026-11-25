// src/home/engine.ts
//
// The confetti simulation. Every piece has a home (in the portrait, on the
// floor drift, or on top of a letter) and a free state (position, velocity,
// spin) that follows simple paper physics: gravity, heavy drag when falling,
// sideways sway as it tumbles. A piece that is "called home" blends from its
// free state to its home over a short time, so the picture always ends sharp.

import { create2DRenderer, createGLRenderer, Renderer, STRIDE } from './renderer';
import { hexToRgb, PieceSpec, rng, Shape, STOCK_LIST } from './portrait';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FloorBand {
  x0: number;
  x1: number;
  y: number;
  /** Let some pieces spill below the line (the seam onto the paper). */
  spill: boolean;
  weight: number;
  /** How high the drift piles up (1 = normal). */
  depthK?: number;
}

export interface Ledge {
  x: number;
  y: number;
  slope: number;
  /** Leaning against a stem: +1 stem on the piece's right, -1 on its left; y is the ground. */
  lean?: number;
}

export interface Layout {
  /** Canvas size in CSS px (hero width, hero height plus the spill margin). */
  w: number;
  h: number;
  heroH: number;
  /** Height of the part of the stage seen on load (the cannons sit just below it). */
  viewH: number;
  slot: Rect;
  floors: FloorBand[];
  ledges: Ledge[];
  small: boolean;
}

const KIND_PORTRAIT = 0;
const KIND_FLOOR = 1;
const KIND_LETTER = 2;

const MODE_REST = 0;
const MODE_HOMING = 1;
const MODE_LOOSE = 2;
const MODE_WAIT = 3;

const TAU = Math.PI * 2;
// Drift mounds along the floor: [centre (fraction of width), width, height].
const MOUNDS: [number, number, number][] = [
  [0.07, 0.05, 0.6],
  [0.36, 0.07, 0.5],
  [0.58, 0.06, 1.0],
  [0.74, 0.09, 1.3],
  [0.93, 0.05, 0.9],
];

export interface EngineOptions {
  specs: PieceSpec[];
  floorCount: number;
  letterCount: number;
  letterScale?: number;
  reduced: boolean;
  noGL?: boolean;
}

export class ConfettiEngine {
  private renderer: Renderer;
  readonly isGL: boolean;
  private n: number;
  private specs: PieceSpec[];
  private reduced: boolean;
  // Static per piece.
  private kind: Uint8Array;
  private shape: Float32Array;
  private hw: Float32Array;
  private hh: Float32Array;
  private col: Float32Array;
  private shade: Float32Array;
  private ha: Float32Array;
  private loose: Uint8Array;
  private late: Float32Array;
  private seed: Float32Array;
  private airK: Float32Array; // how draggy this piece is (size, curl)
  private param: Float32Array; // floor: position along band; letter: ledge pick
  private depth: Float32Array; // floor: px above the line (negative spills below)
  private band: Uint8Array;
  // Home.
  private hx: Float32Array;
  private hy: Float32Array;
  // Free state.
  private px: Float32Array;
  private py: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private ang: Float32Array;
  private av: Float32Array;
  private ph: Float32Array;
  private pr: Float32Array;
  private lift: Float32Array;
  private mode: Uint8Array;
  private t0: Float32Array; // call-home time (or launch time while waiting)
  private dur: Float32Array;
  private gone: Uint8Array; // letter pieces that were knocked off for good
  private hidden: Uint8Array; // dropped by the adaptive quality step
  // Draw buffers.
  private flat: Float32Array;
  private air: Float32Array;
  private out: Float32Array;

  private layout: Layout | null = null;
  private now = 0;
  private active = 0;
  private dirty = true;
  private raf = 0;
  private running = false;
  private last = 0;
  private nextStir = 2;
  private gust: { x: number; y: number; vx: number; vy: number; r: number; puff: boolean }[] = [];
  private lastPtr: { x: number; y: number; t: number } | null = null;
  private rand = rng(1234);
  private sc = 1;
  // Frame timing, for the report.
  private frames: number[] = [];

  constructor(canvas: HTMLCanvasElement, opts: EngineOptions) {
    const r = opts.noGL ? null : createGLRenderer(canvas);
    this.isGL = !!r;
    this.renderer = r || create2DRenderer(canvas)!;
    let specs = opts.specs;
    if (!this.isGL) {
      // The 2D fallback draws fewer pieces: keep the whole backing layer (so the
      // figure stays solid) and a share of the rest, a little larger.
      const rest = specs.filter((sp) => !sp.back).length;
      const keep = Math.min(1, 6000 / Math.max(1, rest));
      const rr = rng(5);
      const grow = 1 + (1 - keep) * 0.45;
      specs = specs
        .filter((sp) => sp.back || rr() < keep)
        .map((sp) => (sp.back ? sp : { ...sp, hw: sp.hw * grow, hh: sp.hh * grow }));
    }
    this.specs = specs;
    this.reduced = opts.reduced;
    const P = specs.length;
    const F = this.isGL ? opts.floorCount : Math.round(opts.floorCount * 0.5);
    const L = opts.letterCount;
    this.firstLetter = P + F;
    const n = (this.n = P + F + L);
    const f32 = () => new Float32Array(n);
    this.kind = new Uint8Array(n);
    this.shape = f32();
    this.hw = f32();
    this.hh = f32();
    this.col = new Float32Array(n * 3);
    this.shade = f32();
    this.ha = f32();
    this.loose = new Uint8Array(n);
    this.late = f32();
    this.seed = f32();
    this.airK = f32();
    this.param = f32();
    this.depth = f32();
    this.band = new Uint8Array(n);
    this.hx = f32();
    this.hy = f32();
    this.px = f32();
    this.py = f32();
    this.vx = f32();
    this.vy = f32();
    this.ang = f32();
    this.av = f32();
    this.ph = f32();
    this.pr = f32();
    this.lift = f32();
    this.mode = new Uint8Array(n);
    this.t0 = f32();
    this.dur = f32();
    this.gone = new Uint8Array(n);
    this.hidden = new Uint8Array(n);
    this.callAt = f32();
    this.flat = new Float32Array(n * STRIDE);
    this.air = new Float32Array(n * STRIDE);
    this.out = new Float32Array(n * STRIDE);

    const rand = rng(99);
    const stock = STOCK_LIST.map(hexToRgb);
    // Floor and letter confetti favour the bright papers.
    const floorPick = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 3, 5, 8, 10, 4, 7, 9, 11];
    for (let i = 0; i < n; i++) {
      this.seed[i] = rand() * TAU;
      this.airK[i] = 0.65 + rand() * 0.8;
      if (i < P) {
        const s = specs[i];
        this.kind[i] = KIND_PORTRAIT;
        this.shape[i] = s.shape;
        this.col[i * 3] = s.r;
        this.col[i * 3 + 1] = s.g;
        this.col[i * 3 + 2] = s.b;
        this.shade[i] = s.shade;
        this.ha[i] = s.angle;
        this.loose[i] = s.loose;
        this.late[i] = s.late;
      } else {
        const letter = i >= P + F;
        this.kind[i] = letter ? KIND_LETTER : KIND_FLOOR;
        const roll = rand();
        this.shape[i] = roll < 0.2 ? Shape.Disc : roll < 0.27 && !letter ? Shape.Ribbon : Shape.Rect;
        const c = stock[floorPick[Math.floor(rand() * floorPick.length)]];
        this.col[i * 3] = c[0];
        this.col[i * 3 + 1] = c[1];
        this.col[i * 3 + 2] = c[2];
        this.shade[i] = 0.93 + rand() * 0.1;
        this.ha[i] = letter ? (rand() - 0.5) * 0.5 : rand() * TAU;
        this.loose[i] = 1;
        this.late[i] = 0;
        this.param[i] = rand();
        // Mostly hugging the line, a few higher, some spilling below it.
        const g = Math.abs(rand() + rand() + rand() - 1.5) / 1.5;
        this.depth[i] = rand() < 0.2 ? -rand() * rand() * 30 : Math.pow(g, 1.5) * 46 + rand() * 4;
        this.band[i] = Math.floor(rand() * 256);
        const ar = this.shape[i] === Shape.Disc ? 1 : this.shape[i] === Shape.Ribbon ? 3.4 : 1.3 + rand() * 0.9;
        const short = letter ? (4.6 + rand() * 2.8) * (opts.letterScale || 1) : 2.6 + rand() * 2.8;
        this.hw[i] = (short * ar) / 2;
        this.hh[i] = short / 2;
      }
    }
  }

  /** Apply a new layout: recompute every home and the piece sizes. */
  setLayout(l: Layout, dpr: number) {
    const first = !this.layout;
    this.layout = l;
    dpr = Math.min(dpr, this.maxDpr);
    this.dpr = dpr;
    this.sc = Math.max(0.55, Math.min(1.25, l.viewH / 900));
    this.renderer.resize(l.w, l.h, dpr);
    const fScale = Math.max(0.75, Math.min(1.3, l.slot.w / 620));
    // Weighted band choice.
    const total = l.floors.reduce((a, b) => a + b.weight, 0) || 1;
    const pickBand = (k: number) => {
      let t = (k / 256) * total;
      for (let b = 0; b < l.floors.length; b++) {
        t -= l.floors[b].weight;
        if (t <= 0) return b;
      }
      return l.floors.length - 1;
    };
    for (let i = 0; i < this.n; i++) {
      const k = this.kind[i];
      if (k === KIND_PORTRAIT) {
        const s = this.specs[i];
        this.hx[i] = l.slot.x + s.u * l.slot.w;
        this.hy[i] = l.slot.y + s.v * l.slot.h;
        this.hw[i] = Math.max(0.9, s.hw * l.slot.w);
        this.hh[i] = Math.max(0.9, s.hh * l.slot.w);
      } else if (k === KIND_LETTER && !this.gone[i] && i - this.firstLetter < l.ledges.length) {
        const led = l.ledges[i - this.firstLetter];
        if (led.lean) {
          // Standing up against the side of a stem, foot on the ground.
          this.shape[i] = Shape.Rect;
          if (this.hw[i] < this.hh[i] * 2.2) this.hw[i] = this.hh[i] * 2.4;
          const th = 0.22 + (this.seed[i] / TAU) * 0.2;
          const hw = this.hw[i];
          this.ha[i] = led.lean > 0 ? -(Math.PI / 2 - th) : -(Math.PI / 2 + th);
          this.hx[i] = led.x - led.lean * (hw * Math.sin(th) + this.hh[i] * Math.cos(th) + 0.5);
          this.hy[i] = led.y - hw * Math.cos(th) + this.hh[i] * Math.sin(th);
        } else {
          const a = Math.atan(led.slope);
          this.ha[i] = a + (this.seed[i] / TAU - 0.5) * 0.25;
          this.hx[i] = led.x;
          this.hy[i] = led.y - this.hh[i] * 0.9;
        }
      } else {
        if (k === KIND_LETTER) this.kind[i] = KIND_FLOOR;
        const b = l.floors[pickBand(this.band[i])];
        if (!b) continue;
        const sizeK = first ? fScale : 1;
        if (first) {
          this.hw[i] *= sizeK;
          this.hh[i] *= sizeK;
        }
        // Gentle clumping along the band.
        const t = this.param[i];
        const x = b.x0 + (t + 0.04 * Math.sin(t * 37 + this.seed[i])) * (b.x1 - b.x0);
        this.hx[i] = Math.max(b.x0, Math.min(b.x1, x));
        // Small drifts: the paper piles up a little in a few places.
        let mound = 0.55;
        for (let m = 0; m < MOUNDS.length; m++) {
          const dx = (this.hx[i] / l.w - MOUNDS[m][0]) / MOUNDS[m][1];
          mound += MOUNDS[m][2] * Math.exp(-dx * dx);
        }
        const d = this.depth[i];
        this.hy[i] = b.y - (d < 0 && !b.spill ? d * 0.45 : d * mound * (b.depthK || 1)) * fScale - 2;
      }
    }
    if (first) {
      if (this.reduced) this.settleAll();
      else this.startIntro();
    } else {
      // Snap anything at rest to its new home.
      for (let i = 0; i < this.n; i++) if (this.mode[i] === MODE_REST) this.restAt(i);
    }
    this.dirty = true;
    this.frame(performance.now(), true);
  }

  private restAt(i: number) {
    this.px[i] = this.hx[i];
    this.py[i] = this.hy[i];
    this.ang[i] = this.ha[i];
    this.ph[i] = 0;
    this.mode[i] = MODE_REST;
  }

  settleAll() {
    for (let i = 0; i < this.n; i++) this.restAt(i);
    this.active = 0;
    this.dirty = true;
  }

  private startIntro() {
    const l = this.layout!;
    const rand = this.rand;
    const sc = this.sc;
    const cannons = [
      { x: -30, y: l.viewH + 40 },
      { x: l.w + 30, y: l.viewH + 40 },
    ];
    for (let i = 0; i < this.n; i++) {
      const k = this.kind[i];
      const vNorm = Math.max(0, Math.min(1, this.hy[i] / l.viewH));
      if (k === KIND_LETTER) {
        // These fall from above on their own, after the picture has mostly formed.
        this.mode[i] = MODE_WAIT;
        this.t0[i] = 1.5 + rand() * 1.3;
        this.dur[i] = 0;
        continue;
      }
      // Each cannon throws toward its own side's half, with plenty of crossing.
      const c = rand() < (this.hx[i] < l.w / 2 ? 0.72 : 0.28) ? cannons[0] : cannons[1];
      this.mode[i] = MODE_WAIT;
      // Two bursts: the left cannon fires first, the right a beat later.
      this.t0[i] = (c === cannons[0] ? 0 : 0.14) + rand() * rand() * 0.42;
      this.px[i] = c.x + (rand() - 0.5) * 30;
      this.py[i] = c.y + (rand() - 0.5) * 20;
      // Aim so the free flight peaks roughly above home.
      const reachX = this.hx[i] - c.x + (rand() - 0.5) * 340 * sc;
      this.vx[i] = reachX * (1.25 + rand() * 0.6);
      this.vy[i] = -(1500 + rand() * 1100) * sc;
      this.ang[i] = rand() * TAU;
      this.av[i] = (rand() - 0.5) * 12;
      this.ph[i] = rand() * TAU;
      this.pr[i] = (rand() < 0.5 ? -1 : 1) * (7 + rand() * 11);
      this.lift[i] = 1;
      // When it is called home: top of the picture first, the hen and the floor last.
      const call =
        k === KIND_FLOOR ? 2.05 + rand() * 0.55 : 0.95 + vNorm * 1.15 + this.late[i] + rand() * rand() * 0.45;
      this.dur[i] = 0.7 + rand() * 0.35;
      this.callAt[i] = call;
    }
    this.active = this.n;
    this.now = 0;
  }

  private callAt = new Float32Array(0);
  private firstLetter = 0;
  private dpr = 1;
  private maxDpr = 2;
  private quality = 0;
  private introFrames: number[] = [];
  private nextCheck = 1.0;
  /** Test hook: extra milliseconds of busy work per frame (simulates a slow device). */
  slowMs = 0;

  /**
   * Adaptive quality, decided from the frame times of the intro: first drop
   * half of the loose paper (halo and floor), then render at device pixel
   * ratio 1. Neither restarts anything.
   */
  private checkQuality() {
    const f = this.introFrames;
    this.introFrames = [];
    if (f.length < 10) return;
    const avg = f.reduce((a, b) => a + b, 0) / f.length;
    if (avg <= 24 || this.quality >= 2) return;
    this.quality++;
    if (this.quality === 1) {
      for (let i = 0; i < this.n; i++) {
        if (this.kind[i] === KIND_LETTER) continue;
        if ((this.loose[i] || this.kind[i] === KIND_FLOOR) && (i & 1)) this.hidden[i] = 1;
      }
    } else if (this.layout) {
      this.maxDpr = 1;
      this.dpr = 1;
      this.renderer.resize(this.layout.w, this.layout.h, 1);
    }
    this.dirty = true;
  }

  /** Free-flight physics for one piece. */
  private stepFree(i: number, dt: number) {
    const sc = this.sc;
    const g = 980 * sc;
    const falling = this.vy[i] > 0;
    // Paper: modest drag going up, heavy drag coming down (it flutters).
    const dragY = falling ? (g / (165 * sc)) * this.airK[i] : 1.1 + 0.5 * this.airK[i];
    const sway = Math.sin(this.ph[i] * 0.5 + this.seed[i]) * 140 * sc;
    this.vx[i] += (-1.3 * this.airK[i] * this.vx[i] + (falling ? sway : 0)) * dt;
    this.vy[i] += (g - dragY * this.vy[i]) * dt;
    this.px[i] += this.vx[i] * dt;
    this.py[i] += this.vy[i] * dt;
    this.ph[i] += this.pr[i] * dt;
    this.ang[i] += this.av[i] * dt;
  }

  private ease(u: number) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return u * u * (3 - 2 * u);
  }

  /** Current drawn position of a piece (blend of free state and home). */
  private shown(i: number, outv: number[]) {
    const m = this.mode[i];
    if (m === MODE_HOMING) {
      const e = this.ease((this.now - this.callAt[i]) / this.dur[i]);
      outv[0] = this.px[i] + (this.hx[i] - this.px[i]) * e;
      outv[1] = this.py[i] + (this.hy[i] - this.py[i]) * e;
      return e;
    }
    if (m === MODE_REST) {
      outv[0] = this.hx[i];
      outv[1] = this.hy[i];
      return 1;
    }
    outv[0] = this.px[i];
    outv[1] = this.py[i];
    return 0;
  }

  private tmp = [0, 0];

  /** Send a piece flying from where it is drawn now; it comes home after `wait` s. */
  private fling(i: number, vx: number, vy: number, spin: number, wait: number, dur: number, lift: number) {
    const p = this.tmp;
    this.shown(i, p);
    if (this.mode[i] === MODE_HOMING) {
      // Keep the visible angle continuous too.
      const e = this.ease((this.now - this.callAt[i]) / this.dur[i]);
      const target = this.ha[i] + TAU * Math.round((this.ang[i] - this.ha[i]) / TAU);
      this.ang[i] += (target - this.ang[i]) * e;
      this.ph[i] = this.ph[i] * (1 - e);
    } else if (this.mode[i] === MODE_REST) {
      this.ang[i] = this.ha[i];
      this.ph[i] = 0;
    }
    if (this.mode[i] !== MODE_LOOSE && this.mode[i] !== MODE_WAIT) this.active++;
    this.px[i] = p[0];
    this.py[i] = p[1];
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.av[i] += (this.rand() - 0.5) * spin;
    this.pr[i] = (this.rand() < 0.5 ? -1 : 1) * (4 + this.rand() * spin);
    this.lift[i] = lift;
    if (this.kind[i] === KIND_LETTER) {
      this.mode[i] = MODE_LOOSE;
      this.gone[i] = 1;
      return;
    }
    this.mode[i] = MODE_HOMING;
    this.callAt[i] = this.now + wait;
    this.dur[i] = dur;
  }

  pointer(x: number, y: number, t: number) {
    if (this.reduced || !this.layout) return;
    const lp = this.lastPtr;
    this.lastPtr = { x, y, t };
    if (!lp || t - lp.t > 120) return;
    const dt = Math.max(8, t - lp.t) / 1000;
    const vx = (x - lp.x) / dt;
    const vy = (y - lp.y) / dt;
    const speed = Math.hypot(vx, vy);
    if (speed < 30) return;
    const r = Math.min(150, 48 + speed * 0.05) * Math.max(0.8, this.sc);
    this.gust.push({ x, y, vx, vy, r, puff: false });
    this.wake();
  }

  puff(x: number, y: number) {
    if (this.reduced || !this.layout) return;
    this.gust.push({ x, y, vx: 0, vy: -200, r: 80 * Math.max(0.8, this.sc), puff: true });
    this.wake();
  }

  /** A second cannon shot: the picture explodes from its own centre, hangs, re-forms. */
  celebrate() {
    if (this.reduced || !this.layout) return;
    const rand = this.rand;
    const sc = this.sc;
    const l = this.layout;
    const ox = l.slot.x + l.slot.w * 0.5;
    const oy = l.slot.y + l.slot.h * 0.45;
    for (let i = 0; i < this.n; i++) {
      if (this.mode[i] === MODE_WAIT) continue;
      if (this.kind[i] === KIND_LETTER && this.mode[i] === MODE_LOOSE) continue;
      const p = this.tmp;
      this.shown(i, p);
      let dx = p[0] - ox;
      let dy = p[1] - oy;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      // Radial, faster near the centre's ring, with spread and an upward kick.
      const sp = (700 + rand() * 1100) * sc;
      const vNorm = Math.max(0, Math.min(1, (this.hy[i] - l.slot.y) / l.slot.h));
      this.fling(
        i,
        dx * sp + (rand() - 0.5) * 300 * sc,
        dy * sp * 0.85 - (350 + rand() * 650) * sc,
        26,
        0.6 + vNorm * 0.45 + rand() * 0.3,
        0.7 + rand() * 0.3,
        1,
      );
    }
  }

  private applyGusts() {
    if (!this.gust.length) return;
    const gs = this.gust;
    this.gust = [];
    const p = this.tmp;
    const rand = this.rand;
    const sc = this.sc;
    for (let gi = 0; gi < gs.length; gi++) {
      const g = gs[gi];
      const r2 = g.r * g.r;
      for (let i = 0; i < this.n; i++) {
        const m = this.mode[i];
        if (m === MODE_WAIT) continue;
        if (m === MODE_LOOSE) continue;
        this.shown(i, p);
        const dx = p[0] - g.x;
        const dy = p[1] - g.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const d = Math.sqrt(d2) || 1;
        const f = 1 - d / g.r;
        const k = f * f;
        let vx: number;
        let vy: number;
        if (g.puff) {
          const sp = (260 + rand() * 380) * sc * k + 60;
          vx = (dx / d) * sp;
          vy = (dy / d) * sp - (180 + rand() * 260) * sc * k;
        } else {
          const sp = Math.min(1600, Math.hypot(g.vx, g.vy));
          vx = (dx / d) * (120 + sp * 0.35) * k + g.vx * 0.32 * k;
          vy = (dy / d) * (120 + sp * 0.35) * k + g.vy * 0.32 * k - (60 + rand() * 140) * k * sc;
        }
        this.fling(i, vx, vy, 10 * k + 3, 0.28 + rand() * 0.35, 0.65 + rand() * 0.35, 0.35 + 0.4 * k);
      }
    }
  }

  private stir() {
    // A very occasional tiny stir among the loose pieces.
    for (let k = 0; k < 2; k++) {
      const i = Math.floor(this.rand() * this.n);
      if (this.mode[i] !== MODE_REST || !this.loose[i] || this.kind[i] === KIND_LETTER) continue;
      this.fling(i, (this.rand() - 0.5) * 30, -20 - this.rand() * 30, 2, 0.12, 0.5, 0.12);
    }
  }

  private landY(x: number, y: number) {
    const l = this.layout!;
    let best = Infinity;
    for (let b = 0; b < l.floors.length; b++) {
      const f = l.floors[b];
      if (x >= f.x0 && x <= f.x1 && f.y >= y - 2 && f.y < best) best = f.y;
    }
    return best;
  }

  private step(dt: number) {
    const now = this.now;
    let active = 0;
    for (let i = 0; i < this.n; i++) {
      const m = this.mode[i];
      if (m === MODE_REST) continue;
      active++;
      if (m === MODE_WAIT) {
        if (now >= this.t0[i]) {
          if (this.kind[i] === KIND_LETTER) {
            // Drop in from above the screen, a little to one side of the ledge.
            this.px[i] = this.hx[i] + (this.rand() - 0.5) * 60;
            this.py[i] = -20 - this.rand() * 120;
            this.vx[i] = (this.hx[i] - this.px[i]) * 0.4;
            this.vy[i] = 120 * this.sc;
            this.ang[i] = this.rand() * TAU;
            this.av[i] = (this.rand() - 0.5) * 6;
            this.ph[i] = this.rand() * TAU;
            this.pr[i] = 6 + this.rand() * 6;
            this.lift[i] = 1;
            const fall = Math.max(0.6, (this.hy[i] - this.py[i]) / (190 * this.sc));
            this.callAt[i] = now + fall * 0.55;
            this.dur[i] = fall * 0.5;
            this.mode[i] = MODE_HOMING;
          } else {
            this.mode[i] = MODE_HOMING;
            // callAt was set at intro start; keep it.
          }
        }
        continue;
      }
      this.stepFree(i, dt);
      if (m === MODE_LOOSE) {
        const ly = this.landY(this.px[i], this.py[i]);
        if (this.py[i] >= ly - 3 && this.vy[i] > 0) {
          this.kind[i] = KIND_FLOOR;
          this.hx[i] = this.px[i];
          this.hy[i] = ly - 2 - this.rand() * 6;
          this.ha[i] = this.ang[i];
          this.mode[i] = MODE_HOMING;
          this.callAt[i] = now;
          this.dur[i] = 0.25;
        } else if (this.py[i] > this.layout!.h + 40 || this.px[i] < -60 || this.px[i] > this.layout!.w + 60) {
          // Blown clean away.
          this.mode[i] = MODE_REST;
          this.hw[i] = 0;
          this.hh[i] = 0;
          this.hx[i] = -100;
          this.hy[i] = -100;
        }
        continue;
      }
      if (now >= this.callAt[i] + this.dur[i]) {
        this.restAt(i);
        active--;
      }
    }
    this.active = active;
  }

  private write() {
    const flat = this.flat;
    const air = this.air;
    let nf = 0;
    let na = 0;
    const p = this.tmp;
    for (let i = 0; i < this.n; i++) {
      const m = this.mode[i];
      if (m === MODE_WAIT) continue;
      if (this.hw[i] <= 0 || this.hidden[i]) continue;
      let o: number;
      let buf: Float32Array;
      let x: number;
      let y: number;
      let a: number;
      let flip: number;
      let z: number;
      if (m === MODE_REST) {
        buf = flat;
        o = nf++ * STRIDE;
        x = this.hx[i];
        y = this.hy[i];
        a = this.ha[i];
        flip = 1;
        z = 0;
      } else {
        buf = air;
        o = na++ * STRIDE;
        const e = this.shown(i, p);
        x = p[0];
        y = p[1];
        const target = this.ha[i] + TAU * Math.round((this.ang[i] - this.ha[i]) / TAU);
        a = this.ang[i] + (target - this.ang[i]) * e;
        const c = Math.cos(this.ph[i]);
        flip = c + (1 - c) * e;
        z = this.lift[i] * (1 - e);
      }
      buf[o] = x;
      buf[o + 1] = y;
      buf[o + 2] = a;
      buf[o + 3] = flip;
      buf[o + 4] = this.hw[i];
      buf[o + 5] = this.hh[i];
      buf[o + 6] = this.shape[i];
      buf[o + 7] = z;
      buf[o + 8] = this.col[i * 3];
      buf[o + 9] = this.col[i * 3 + 1];
      buf[o + 10] = this.col[i * 3 + 2];
      buf[o + 11] = this.shade[i];
    }
    this.out.set(flat.subarray(0, nf * STRIDE), 0);
    this.out.set(air.subarray(0, na * STRIDE), nf * STRIDE);
    this.renderer.draw(this.out, nf, na);
  }

  private frame = (t: number, force = false) => {
    if (!this.layout) return;
    const dtRaw = this.last ? (t - this.last) / 1000 : 1 / 60;
    this.last = t;
    const dt = Math.min(1 / 30, Math.max(0, dtRaw));
    const wasActive = this.active > 0 || this.gust.length > 0;
    if (this.slowMs) {
      const until = performance.now() + this.slowMs;
      while (performance.now() < until) {
        /* busy */
      }
    }
    if (!this.reduced && this.quality < 2 && this.now < 2.2 && dtRaw > 0) {
      this.introFrames.push(dtRaw * 1000);
      if (this.now >= this.nextCheck) {
        this.nextCheck += 1.0;
        this.checkQuality();
      }
    }
    if (!this.reduced) {
      this.now += dt;
      if (this.now > this.nextStir && this.active === 0) {
        this.nextStir = this.now + 0.8 + this.rand() * 1.6;
        this.stir();
      }
      this.applyGusts();
      if (this.active > 0) {
        // Two substeps keep the fast launch stable.
        this.step(dt / 2);
        this.step(dt / 2);
      }
    }
    if (wasActive || this.dirty || force || this.active > 0) {
      const t1 = performance.now();
      this.write();
      this.dirty = false;
      if (wasActive) {
        this.frames.push(dtRaw * 1000);
        if (this.frames.length > 600) this.frames.shift();
        (window as any).__cfStats = {
          pieces: this.n,
          quality: this.quality,
          dpr: this.dpr,
          gl: this.isGL,
          lastWorkMs: performance.now() - t1,
          frames: this.frames.slice(-240),
        };
      }
    }
    if (this.running) this.raf = requestAnimationFrame(this.frame);
  };

  private wake() {
    // The loop runs whenever the stage is visible; offscreen, work waits for it.
  }

  run(on: boolean) {
    if (this.reduced) on = false;
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.frame);
    } else {
      cancelAnimationFrame(this.raf);
    }
  }

  destroy() {
    this.run(false);
    this.renderer.destroy();
  }
}
