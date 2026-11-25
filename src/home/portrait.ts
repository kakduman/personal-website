// src/home/portrait.ts
//
// Turns the selfie into a list of paper confetti pieces. The crop is sampled
// on an adaptive grid (a quadtree split where the picture has detail, so the
// eyes, mouth and the hen's head get small pieces and the sky gets big ones),
// then every piece takes the photo's colour pulled part of the way toward the
// nearest paper stock. Positions are in slot units (0..1 across the crop), so
// the same pieces can be laid out at any size.

export const STOCK: Record<string, string> = {
  white: '#FFFFFF',
  cream: '#F6E7C8',
  blush: '#F5B8A8',
  coral: '#F2674A',
  orange: '#F28C28',
  sunflower: '#F7C531',
  sage: '#A8C69F',
  green: '#2F9E6E',
  sky: '#8EC5E8',
  blue: '#3B6FE0',
  lilac: '#B79CED',
  chocolate: '#5A3A2E',
  slate: '#55617A',
};

export const STOCK_LIST = Object.keys(STOCK).map((k) => STOCK[k]);

export const Shape = { Rect: 0, Disc: 1, Ribbon: 2 } as const;
export type ShapeId = 0 | 1 | 2;

export interface PieceSpec {
  /** Home position in slot units (x across the slot width, y down the slot height). */
  u: number;
  v: number;
  /** Half extents as a fraction of slot width. */
  hw: number;
  hh: number;
  angle: number;
  shape: ShapeId;
  r: number;
  g: number;
  b: number;
  shade: number;
  /** 0 = dense core, 1 = loose edge piece (may be stirred). */
  loose: number;
  /** Seconds of extra delay in the intro (the hen lands last). */
  late: number;
  /** Part of the backing layer under the figure. */
  back?: boolean;
}

// 4:5 crop of the 1592x2048 photo around the face and the hen.
export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}
// Both crops share one aspect ratio (0.718), which the CSS slot matches.
export const CROP_WIDE: Crop = { x: 200, y: 58, w: 1200, h: 1671 };
// Phones: closer in, so the face is bigger on a narrow screen.
export const CROP_CLOSE: Crop = { x: 318, y: 96, w: 1030, h: 1435 };

// Rough silhouette of Koray and the hen, in source pixels (hand traced).
const FIGURE: [number, number][] = [
  [820, 88], [930, 120], [995, 210], [1000, 330], [985, 450], [940, 600], [880, 690], [900, 770],
  [1010, 830], [1060, 920], [1090, 1010], [1170, 1010], [1225, 1035], [1268, 1090], [1296, 1190],
  [1236, 1205], [1196, 1240], [1160, 1290], [1150, 1420], [1162, 1560], [1162, 2048], [96, 2048],
  [100, 1500], [112, 1250], [150, 1010], [200, 880], [282, 730], [440, 668], [622, 650], [600, 560],
  [572, 440], [585, 300], [640, 170], [720, 105],
];
// The hen's head and body, for the late landing and a little extra detail.
const HEN: [number, number][] = [
  [1090, 1020], [1200, 1015], [1270, 1090], [1300, 1195], [1200, 1240], [1160, 1300], [1160, 1560],
  [1060, 1760], [960, 1800], [820, 1700], [760, 1520], [745, 1330], [800, 1230], [960, 1180],
];
// The other man at the right edge: removed.
const OTHER: [number, number][] = [
  [1306, 270], [1600, 270], [1600, 2048], [1158, 2048], [1146, 1420], [1150, 920], [1180, 690],
  [1300, 600], [1316, 540],
];
// Face, for finer pieces.
const FACE = { x: 785, y: 455, rx: 215, ry: 270 };
const HEN_HEAD = { x: 1190, y: 1120, rx: 120, ry: 110 };

function boxBlur(src: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const norm = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += src[row + Math.min(w - 1, Math.max(0, k))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc * norm;
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += tmp[Math.min(h - 1, Math.max(0, k)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc * norm;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Tiny seeded PRNG so the portrait is the same on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
function toLab(r: number, g: number, b: number): [number, number, number] {
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(X);
  const fy = f(Y);
  const fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const STOCK_RGB = STOCK_LIST.map(hexToRgb);
const STOCK_LAB = STOCK_RGB.map(([r, g, b]) => toLab(r, g, b));

/** Colour tuning, kept together so it can be adjusted by eye. */
export const TUNE = {
  contrast: 1.16,
  saturation: 1.34,
  /** How far each piece is pulled toward its paper stock (0 = photo, 1 = stock). */
  pull: 0.5,
  /** Lightness weighs this much more than hue when choosing the stock. */
  lightWeight: 2.6,
};

// Paper families: warm papers for warm pixels, cool for cool, and a set for greys.
// Stock order: white cream blush coral orange sunflower sage green sky blue lilac chocolate slate.
const WARM = [0, 1, 2, 3, 4, 5, 11];
const COOL = [0, 6, 7, 8, 9, 10, 12];
const GREY_LIGHT = [0, 1, 8, 10];
const GREY_LIGHT_FIGURE = [0, 1, 1, 2];
const GREY_DARK = [11, 12, 10, 1];
const GREY_DARK_FIGURE = [11, 11, 11, 12];

// Skin: a narrow band of papers so the face reads as even, warm skin.
const SKIN_LIGHT = [2, 1, 0]; // blush, cream, white (teeth, highlights)
const SKIN_WARM = [2, 3]; // blush and coral: cheeks and lips only
const SKIN_SHADOW = [2, 3, 11];
const DARK = [11];
// Hoodie folds: cream and white, blush or lilac in shadow.
const HOODIE = [0, 1, 2];
const HOODIE_SHADOW = [1, 2, 10];

function pickStock(
  L: number,
  a: number,
  b: number,
  rand: () => number,
  chroma: number,
  inFigure: boolean,
  face: number,
  chin = 0,
) {
  const hue = (Math.atan2(b, a) * 180) / Math.PI; // -180..180
  let family: number[];
  let exact = false;
  if (chin > 0.5) {
    // Under the chin: shaded skin, coral and blush, chocolate only at its darkest.
    if (L < 20) return 11;
    if (L < 36) return rand() < 0.8 ? 3 : 11;
    return L < 58 ? (rand() < 0.65 ? 3 : 2) : 2;
  }
  if (face > 0.5) {
    exact = true;
    if (L < 32) family = DARK;
    else if (L < 50) family = SKIN_SHADOW;
    else if (a > 27 && L < 66) family = SKIN_WARM;
    else family = SKIN_LIGHT;
  } else if (inFigure && L > 55 && chroma < 16 && !(hue > 35 && hue < 100 && chroma > 12)) family = L < 64 ? HOODIE_SHADOW : HOODIE;
  else if (chroma < 9) family = L > 55 ? (inFigure ? GREY_LIGHT_FIGURE : GREY_LIGHT) : inFigure ? GREY_DARK_FIGURE : GREY_DARK;
  else if (hue > -25 && hue < 115) family = WARM;
  else family = COOL;
  // Nearest by lightness first, hue second.
  const d = family.map((i) => {
    const [sl, sa, sb] = STOCK_LAB[i];
    const dl = (L - sl) * TUNE.lightWeight;
    const da = a - sa;
    const db = b - sb;
    return dl * dl + (da * da + db * db) * 0.5;
  });
  const idx = d.map((_, i) => i).sort((i, j) => d[i] - d[j]);
  if (exact) return family[idx[0]];
  const t = rand();
  // Mostly the nearest paper, sometimes the next one, so flat areas get a mix.
  const k = t < 0.68 ? 0 : t < 0.94 ? 1 : 2;
  return family[idx[Math.min(k, idx.length - 1)]];
}

interface Cell {
  x: number;
  y: number;
  s: number;
  score: number;
}

/** Max-heap on score. */
class Heap {
  a: Cell[] = [];
  push(c: Cell) {
    const a = this.a;
    a.push(c);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].score >= a[i].score) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): Cell | undefined {
    const a = this.a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].score > a[m].score) m = l;
        if (r < a.length && a[r].score > a[m].score) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Build the portrait. `budget` is the number of pieces in the picture itself
 * (loose scatter is added on top, about 7%).
 */
export function buildPortrait(
  img: HTMLImageElement,
  budget: number,
  CROP: Crop = CROP_WIDE,
  phone = false,
  seed = 7,
): PieceSpec[] {
  const rand = rng(seed);
  const SW = 400;
  const SH = Math.round((SW * CROP.h) / CROP.w);
  const cv = document.createElement('canvas');
  cv.width = SW;
  cv.height = SH;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, SW, SH);
  const px = ctx.getImageData(0, 0, SW, SH).data;

  // Masks, rasterised at sample resolution: figure (blurred), hen, other man.
  const sx = SW / CROP.w;
  const sy = SH / CROP.h;
  const maskOf = (poly: [number, number][], blur: number) => {
    const m = document.createElement('canvas');
    m.width = SW;
    m.height = SH;
    const c = m.getContext('2d', { willReadFrequently: true })!;
    c.filter = blur ? `blur(${blur}px)` : 'none';
    c.fillStyle = '#fff';
    c.beginPath();
    poly.forEach(([x, y], i) => {
      const X = (x - CROP.x) * sx;
      const Y = (y - CROP.y) * sy;
      if (i) c.lineTo(X, Y);
      else c.moveTo(X, Y);
    });
    c.closePath();
    c.fill();
    const d = c.getImageData(0, 0, SW, SH).data;
    const out = new Float32Array(SW * SH);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
    return out;
  };
  const figure = maskOf(FIGURE, 5);
  const halo = maskOf(FIGURE, 34);
  const hen = maskOf(HEN, 3);
  const other = maskOf(OTHER, 0);
  const faceMask = new Float32Array(SW * SH);
  const chinMask = new Float32Array(SW * SH);
  for (let y = 0; y < SH; y++) {
    for (let x = 0; x < SW; x++) {
      const fx = (x / (SW / CROP.w) + CROP.x - FACE.x) / FACE.rx;
      const fy = (y / (SH / CROP.h) + CROP.y - FACE.y) / FACE.ry;
      // The neck and the shadow under the chin count as skin too.
      const nx = (x / (SW / CROP.w) + CROP.x - 760) / 150;
      const ny = (y / (SH / CROP.h) + CROP.y - 690) / 75;
      const neck = 1 - smooth(0.6, 1.0, Math.hypot(nx, ny));
      faceMask[y * SW + x] = Math.max(1 - smooth(0.7, 1.0, Math.hypot(fx, fy)), neck);
      const jx = (x / (SW / CROP.w) + CROP.x - 775) / 140;
      const jy = (y / (SH / CROP.h) + CROP.y - 655) / 45;
      chinMask[y * SW + x] = Math.max(neck, 1 - smooth(0.6, 1.0, Math.hypot(jx, jy)));
    }
  }

  // Per-pixel colour, contrast and saturation lifted, plus the "void" flag for
  // the other man (anything in his zone that is not the hen's warm colour).
  const n = SW * SH;
  const R = new Float32Array(n);
  const G = new Float32Array(n);
  const B = new Float32Array(n);
  const V = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let r = px[i * 4] / 255;
    let g = px[i * 4 + 1] / 255;
    let b = px[i * 4 + 2] / 255;
    const warm = r > 0.38 && r - b > 0.22 && r >= g;
    V[i] = other[i] > 0.5 && !(warm && hen[i] > 0.2) ? 1 : 0;
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    // The hen blazes; skin stays gentle.
    const satK = TUNE.saturation + 0.4 * hen[i] - 0.42 * faceMask[i];
    r = l + satK * (r - l);
    g = l + satK * (g - l);
    b = l + satK * (b - l);
    R[i] = clamp01(0.5 + TUNE.contrast * (r - 0.5));
    G[i] = clamp01(0.5 + TUNE.contrast * (g - 0.5));
    B[i] = clamp01(0.5 + TUNE.contrast * (b - 0.5));
  }

  // Local contrast: an unsharp mask on lightness, strongest on the face and the
  // hen's head, so eyes, teeth and the comb survive being cut into paper.
  {
    const Lr = new Float32Array(n);
    for (let i = 0; i < n; i++) Lr[i] = 0.3 * R[i] + 0.59 * G[i] + 0.11 * B[i];
    const bl = boxBlur(boxBlur(Lr, SW, SH, 4), SW, SH, 4);
    for (let i = 0; i < n; i++) {
      const k = 0.7 + 0.5 * faceMask[i] + 0.6 * hen[i];
      const d = k * (Lr[i] - bl[i]);
      R[i] = clamp01(R[i] + d);
      G[i] = clamp01(G[i] + d);
      B[i] = clamp01(B[i] + d);
    }
    // Skin: average neighbouring pixels a little so the paper agrees with itself.
    const sR = boxBlur(R, SW, SH, 1);
    const sG = boxBlur(G, SW, SH, 1);
    const sB = boxBlur(B, SW, SH, 1);
    for (let i = 0; i < n; i++) {
      const t = faceMask[i] * 0.6;
      R[i] += (sR[i] - R[i]) * t;
      G[i] += (sG[i] - G[i]) * t;
      B[i] += (sB[i] - B[i]) * t;
    }
  }

  // Summed-area tables for fast cell statistics.
  const W1 = SW + 1;
  const sat = (src: Float32Array, sq: boolean) => {
    const t = new Float64Array(W1 * (SH + 1));
    for (let y = 0; y < SH; y++) {
      let row = 0;
      for (let x = 0; x < SW; x++) {
        const v = src[y * SW + x];
        row += sq ? v * v : v;
        t[(y + 1) * W1 + x + 1] = t[y * W1 + x + 1] + row;
      }
    }
    return t;
  };
  const tR = sat(R, false);
  const tG = sat(G, false);
  const tB = sat(B, false);
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = 0.3 * R[i] + 0.59 * G[i] + 0.11 * B[i];
  const tL = sat(L, false);
  const tL2 = sat(L, true);
  const tF = sat(figure, false);
  const tHalo = sat(halo, false);
  const tFace = sat(faceMask, false);
  const tChin = sat(chinMask, false);
  const tH = sat(hen, false);
  const tV = sat(V, false);
  const box = (t: Float64Array, x0: number, y0: number, x1: number, y1: number) => {
    x0 = Math.max(0, Math.min(SW, Math.round(x0)));
    x1 = Math.max(0, Math.min(SW, Math.round(x1)));
    y0 = Math.max(0, Math.min(SH, Math.round(y0)));
    y1 = Math.max(0, Math.min(SH, Math.round(y1)));
    const a = Math.max(1, (x1 - x0) * (y1 - y0));
    return (t[y1 * W1 + x1] - t[y0 * W1 + x1] - t[y1 * W1 + x0] + t[y0 * W1 + x0]) / a;
  };

  const faceW = (x: number, y: number) => {
    const fx = ((x / sx + CROP.x) - FACE.x) / FACE.rx;
    const fy = ((y / sy + CROP.y) - FACE.y) / FACE.ry;
    return 1 - smooth(0.6, 1.15, Math.hypot(fx, fy));
  };

  const score = (c: Cell) => {
    const m = box(tL, c.x, c.y, c.x + c.s, c.y + c.s);
    const m2 = box(tL2, c.x, c.y, c.x + c.s, c.y + c.s);
    const sd = Math.sqrt(Math.max(0, m2 - m * m));
    const cx = c.x + c.s / 2;
    const cy = c.y + c.s / 2;
    const fig = box(tF, c.x, c.y, c.x + c.s, c.y + c.s);
    const hn = box(tH, c.x, c.y, c.x + c.s, c.y + c.s);
    const hx = ((cx / sx + CROP.x) - HEN_HEAD.x) / HEN_HEAD.rx;
    const hy = ((cy / sy + CROP.y) - HEN_HEAD.y) / HEN_HEAD.ry;
    const henHead = 1 - smooth(0.5, 1.1, Math.hypot(hx, hy));
    const importance = 0.02 + 0.06 * fig + (phone ? 0.32 : 0.2) * faceW(cx, cy) + 0.08 * hn + (phone ? 0.22 : 0.12) * henHead;
    return c.s * (sd + importance);
  };

  // Level-0 grid: 10 px cells (40 x 50), split down to 1.25 px.
  const base = 8;
  const minS = 1.25;
  const heap = new Heap();
  let count = 0;
  for (let y = 0; y < SH; y += base) {
    for (let x = 0; x < SW; x += base) {
      const c = { x, y, s: base, score: 0 };
      c.score = score(c);
      heap.push(c);
      count++;
    }
  }
  const finished: Cell[] = [];
  while (count < budget) {
    const c = heap.pop();
    if (!c) break;
    if (c.s / 2 < minS) {
      finished.push(c);
      continue;
    }
    const h = c.s / 2;
    for (let k = 0; k < 4; k++) {
      const d = { x: c.x + (k & 1) * h, y: c.y + (k >> 1) * h, s: h, score: 0 };
      d.score = score(d);
      heap.push(d);
    }
    count += 3;
  }
  const cells = finished.concat(heap.a);

  const out: PieceSpec[] = [];
  const aspect = SH / SW; // 1.25: v units are taller than u units

  // A backing layer of larger paper under the figure, so no indigo shows through
  // inside it. It is drawn first; the detailed pieces lie on top.
  for (let y = 0; y < SH; y += 6) {
    for (let x = 0; x < SW; x += 6) {
      const fig = box(tF, x, y, x + 6, y + 6);
      const voidF = box(tV, x, y, x + 6, y + 6);
      if (fig < 0.85 || voidF > 0.2) continue;
      const u0 = (x + 3) / SW;
      const v0 = (y + 3) / SH;
      // Leave the crop's edges to dissolve as before.
      if (Math.min(u0, 1 - u0) < 0.05 + rand() * 0.1 || v0 > (phone ? 0.86 + rand() * 0.08 : 0.94 + rand() * 0.05)) continue;
      let r = box(tR, x, y, x + 6, y + 6);
      let g = box(tG, x, y, x + 6, y + 6);
      let b = box(tB, x, y, x + 6, y + 6);
      const [Ll, La, Lb] = toLab(r, g, b);
      const fc = box(tFace, x, y, x + 6, y + 6);
      const ch = box(tChin, x, y, x + 6, y + 6);
      const si = pickStock(Ll, La, Lb, rand, Math.hypot(La, Lb), true, fc, ch);
      const [tr, tg, tb] = STOCK_RGB[si];
      const bp = ch > 0.5 ? 0.65 : 0.45;
      r += (tr - r) * bp;
      g += (tg - g) * bp;
      b += (tb - b) * bp;
      const s6 = (6 / SW) * 1.25;
      out.push({
        u: u0 + (rand() - 0.5) * 0.004,
        v: v0 + (rand() - 0.5) * 0.004,
        hw: s6 * 0.75,
        hh: s6 * 0.6,
        angle: rand() * Math.PI * 2,
        shape: Shape.Rect,
        r,
        g,
        b,
        shade: 0.97 + rand() * 0.04,
        loose: 0,
        late: box(tH, x, y, x + 6, y + 6) > 0.4 ? 0.35 : 0,
        back: true,
      });
    }
  }
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const cx = c.x + c.s / 2;
    const cy = c.y + c.s / 2;
    const fig = box(tF, c.x, c.y, c.x + c.s, c.y + c.s);
    const voidF = box(tV, c.x, c.y, c.x + c.s, c.y + c.s);
    const hn = box(tH, c.x, c.y, c.x + c.s, c.y + c.s);
    let u = cx / SW;
    let v = cy / SH;
    // Distance to the crop edge, in u units; the bottom fades less (the floor is there).
    const e = Math.min(u, 1 - u, v * aspect, (1 - v) * aspect * (phone ? 0.75 : 2.2));
    const edge = 1 - smooth(0.01, 0.1, e); // 1 at the border
    // The figure is dense; the background thins out into a loose halo of paper.
    const hl = box(tHalo, c.x, c.y, c.x + c.s, c.y + c.s);
    let keep = 1;
    if (voidF > 0.5) keep = 0.04;
    else if (fig < 0.5) keep = (0.07 + 0.85 * Math.pow(hl, 1.3)) * (1 - edge * 0.7);
    else keep = 1 - edge * (phone && v > 0.8 ? 0.7 : 0.35);
    if (rand() > keep) continue;

    let r = box(tR, c.x, c.y, c.x + c.s, c.y + c.s);
    let g = box(tG, c.x, c.y, c.x + c.s, c.y + c.s);
    let b = box(tB, c.x, c.y, c.x + c.s, c.y + c.s);
    const [Ll, La, Lb] = toLab(r, g, b);
    const chroma = Math.hypot(La, Lb);
    const fc = box(tFace, c.x, c.y, c.x + c.s, c.y + c.s);
    const ch = box(tChin, c.x, c.y, c.x + c.s, c.y + c.s);
    let si = pickStock(Ll, La, Lb, rand, chroma, fig > 0.5, fc, ch);
    if (voidF > 0.5) si = [8, 10, 0, 1][Math.floor(rand() * 4)];
    const [tr, tg, tb] = STOCK_RGB[si];
    const pull =
      voidF > 0.5
        ? 1
        : fig < 0.5
          ? 0.72 + rand() * 0.2
          : ch > 0.5
            ? 0.62 + rand() * 0.06
            : fc > 0.5
              ? 0.42 + rand() * 0.06
            : TUNE.pull * (0.8 + rand() * 0.4) + edge * 0.3;
    r += (tr - r) * pull;
    g += (tg - g) * pull;
    b += (tb - b) * pull;

    // Jitter inside the cell; loose edge pieces wander outward.
    const cellU = c.s / SW;
    u += (rand() - 0.5) * cellU * 0.9;
    v += (rand() - 0.5) * (c.s / SH) * 0.9;
    const loose = edge > 0.35 || fig < 0.5 ? 1 : 0;
    if (fig < 0.5 && edge > 0.2 && rand() < edge * 0.8) {
      const du = u - 0.5;
      const dv = v - 0.55;
      const dl = Math.hypot(du, dv) || 1;
      const push = rand() * rand() * 0.14 * edge;
      u += (du / dl) * push;
      v += (dv / dl) * push * 0.8;
    }
    // On phones the figure crumbles downward into the floor drift; elsewhere
    // nothing settles below the picture's own bottom edge.
    if (phone && v > 0.8 && rand() < edge) v += rand() * rand() * 0.05;
    v = Math.min(v, phone ? 1.03 : 0.995);

    // Size: a little larger than the cell so neighbours overlap like real paper.
    const big = (fig > 0.5 ? (c.s >= 4 ? 1.7 : 1.45) : c.s >= 4 ? 1.5 : 1.32) + rand() * 0.35 + edge * 0.3;
    const area = cellU * cellU * big * big;
    const roll = rand();
    let shape: ShapeId = Shape.Rect;
    let ar = 1.15 + rand() * 0.9; // long side / short side
    if (roll < (fig < 0.5 ? 0.2 : 0.06)) {
      shape = Shape.Disc;
      ar = 1;
    } else if (roll < 0.26 && fig < 0.5 && cellU > 0.012) {
      shape = Shape.Ribbon;
      ar = 3 + rand() * 1.5;
    }
    const short = Math.sqrt(area / ar);
    out.push({
      u,
      v,
      hw: (short * ar) / 2,
      hh: short / 2,
      angle: rand() * Math.PI * 2,
      shape,
      r,
      g,
      b,
      shade: fc > 0.5 ? 0.98 + rand() * 0.04 : 0.95 + rand() * 0.09,
      loose,
      late: hn > 0.4 ? 0.35 + rand() * 0.25 : 0,
    });
  }

  // Loose scatter beyond the crop: paper that missed the picture.
  const extra = Math.round(budget * 0.05);
  const bgStocks = [0, 1, 8, 10, 2, 6, 5];
  for (let i = 0; i < extra; i++) {
    // Anywhere around the picture, never far to the left (the name is there).
    const u = -0.04 + rand() * 1.12;
    const v = -0.04 + rand() * 1.0;
    const sxp = Math.max(0, Math.min(SW - 1, Math.round(u * SW)));
    const syp = Math.max(0, Math.min(SH - 1, Math.round(v * SH)));
    if (figure[syp * SW + sxp] > 0.3 || rand() < 0.35) continue;
    const si = bgStocks[Math.floor(rand() * bgStocks.length)];
    const [r, g, b] = STOCK_RGB[si];
    const s = 0.007 + rand() * 0.012;
    const disc = rand() < 0.2;
    const ar = disc ? 1 : 1.3 + rand();
    out.push({
      u,
      v,
      hw: (s * ar) / 2,
      hh: s / 2,
      angle: rand() * Math.PI * 2,
      shape: disc ? Shape.Disc : Shape.Rect,
      r,
      g,
      b,
      shade: 0.94 + rand() * 0.1,
      loose: 1,
      late: 0,
    });
  }
  return out;
}
