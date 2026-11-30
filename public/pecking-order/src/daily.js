// Pure puzzle generation: same date -> same axis, same cards, same order, for everyone.
import { AXES, FROZEN } from './data.js?v=20261130064657';

// Daily puzzles rotate through the daily set; practice uses its own set so it never spoils one.
export const DAILY = AXES.filter((a) => a.pool !== 'practice');
export const PRACTICE = AXES.filter((a) => a.pool === 'practice');

export const MAX_CARDS = 10;          // cards to place; the line starts with one more
const EPOCH = Date.UTC(2026, 10, 28); // puzzle #1, an Eastern-time calendar date

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Position of a value on its axis; distances between cards are measured here.
export function pos(axis, v) {
  if (axis.scale === 'log') return Math.log10(v);
  if (axis.scale === 'logK') return Math.log10(v + 273.15);
  return v;
}

// Local calendar date -> puzzle number (1-based).
// Everyone plays the same puzzle: the day turns over at midnight US Eastern time,
// wherever the player is.
const ZONE = 'America/New_York';
const ET = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
});
export function easternParts(t = Date.now()) {
  const p = {};
  for (const { type, value } of ET.formatToParts(t)) p[type] = +value;
  return p; // { year, month, day, hour, minute, second }
}
export function dayNumber(now = Date.now()) {
  const p = easternParts(now);
  return Math.round((Date.UTC(p.year, p.month - 1, p.day) - EPOCH) / 86400000) + 1;
}
// Milliseconds until the next midnight Eastern (handles the 23- and 25-hour DST days).
export function msToNextDay(now = Date.now()) {
  const p = easternParts(now);
  let t = now + (24 * 3600 - (p.hour * 3600 + p.minute * 60 + p.second)) * 1000 - (now % 1000);
  const h = easternParts(t).hour;
  if (h === 23) t += 3600000; else if (h === 1) t -= 3600000;
  return t - now;
}

// A daily category is a group of one or more bands that share a name (Land area: small places,
// cities, countries...). Categories go round in shuffled blocks, so every one comes up once
// per block; a category with several bands takes them in turn, block after block.
const GROUPS = [];
for (const a of DAILY) {
  const g = GROUPS.find((x) => x[0].group === a.group);
  if (g) g.push(a); else GROUPS.push([a]);
}
// A category that closed the previous block never opens the next one, so the same category
// is always at least a week apart. Only the head of a block is rearranged, never its tail.
const APART = Math.min(7, Math.floor(GROUPS.length / 4));
function shuffled(block) {
  return shuffle(GROUPS.map((_, i) => i), rng(block * 7919 + 13));
}
function blockOrder(block) {
  const order = shuffled(block), tail = shuffled(block - 1).slice(GROUPS.length - APART);
  let m = APART;
  for (let i = 0; i < APART; i++) {
    if (!tail.includes(order[i])) continue;
    while (tail.includes(order[m])) m++;
    [order[i], order[m]] = [order[m], order[i]];
    m++;
  }
  return order;
}
export function axisForDay(n) {
  const d = n - 2, len = GROUPS.length;
  const block = Math.floor(d / len), i = ((d % len) + len) % len;
  const k = blockOrder(block)[i], bands = GROUPS[k];
  const first = Math.floor(rng(k * 104729 + 7)() * bands.length);
  return bands[(((block + first) % bands.length) + bands.length) % bands.length];
}

// How far apart (in position units) a new card must be from every card already on the line:
// wide for the first card, tight for the last. The last gap is the category's own minimum
// (minGap, set in scripts/build_data.py) where it has one. Whole-number linear axes (years)
// never allow ties.
const intCache = new Map();
function gaps(axis, range) {
  if (!intCache.has(axis)) intCache.set(axis, axis.scale === 'linear' && axis.items.every(([, v]) => Number.isInteger(v)));
  return [range / 14, axis.minGap ?? Math.max(range / 240, intCache.get(axis) ? 1 : 1e-9)];
}

// A puzzle is dealt from a window of neighbouring items, not the whole category, so its
// cards sit closer together and take more thought: WINDOW of the items, at least MIN_WINDOW.
const WINDOW = 0.7, MIN_WINDOW = 16;

function attempt(axis, rand) {
  const ranked = axis.items.map(([name, value]) => ({ name, value, t: pos(axis, value) })).sort((a, b) => a.t - b.t);
  const size = Math.min(ranked.length, Math.max(MIN_WINDOW, Math.ceil(ranked.length * WINDOW)));
  const from = Math.floor(rand() * (ranked.length - size + 1));
  const pool = ranked.slice(from, from + size);
  const [gapStart, gapEnd] = gaps(axis, pool[size - 1].t - pool[0].t);
  // Start from the middle of the window so the first placement is a real question.
  const q = Math.floor(size / 4);
  const start = pool[q + Math.floor(rand() * (size - 2 * q))];
  const run = [start];
  const order = shuffle(pool.filter((c) => c !== start), rand);
  for (let i = 1; i <= MAX_CARDS; i++) {
    // Required separation shrinks geometrically: early cards are easy, late ones tight.
    const gap = gapStart * (gapEnd / gapStart) ** ((i - 1) / (MAX_CARDS - 1));
    const k = order.findIndex((c) => run.every((p) => Math.abs(p.t - c.t) >= gap));
    if (k < 0) break;
    run.push(order.splice(k, 1)[0]);
  }
  return run;
}

// run[0] is already on the table; run[1..] are dealt in order.
export function buildRun(axis, seed) {
  let best = [];
  for (let i = 0; i < 60 && best.length <= MAX_CARDS; i++) {
    const run = attempt(axis, rng(seed * 101 + i));
    if (run.length > best.length) best = run;
  }
  return best;
}

export function dailyPuzzle(n) {
  // Days already played are frozen card for card, so data changes never alter them.
  const f = FROZEN[Math.max(n, 1)];
  if (f) return { n, axis: f.axis, run: f.run.map(([name, value]) => ({ name, value, t: pos(f.axis, value) })) };
  const axis = axisForDay(n);
  return { n, axis, run: buildRun(axis, n * 2654435761) };
}
