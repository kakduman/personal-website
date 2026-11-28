// Pure puzzle generation: same date -> same axis, same cards, same order, for everyone.
import { AXES } from './data.js';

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

// Axes go round in shuffled blocks, so every axis comes up once per block.
function blockOrder(block) {
  return shuffle(AXES.map((_, i) => i), rng(block * 7919 + 13));
}
// Day 1 is always "Which came first". After that the rotation runs, never repeating
// an axis two days running.
const FIRST = AXES.findIndex((a) => a.id === 'year');
function rotation(d) {
  const len = AXES.length;
  const block = Math.floor(d / len), i = ((d % len) + len) % len;
  const order = blockOrder(block);
  const prevLast = blockOrder(block - 1)[len - 1];
  if (order[0] === prevLast) [order[0], order[1]] = [order[1], order[0]];
  return order[i];
}
export function axisForDay(n) {
  if (n <= 1) return AXES[FIRST];
  let k = rotation(n - 2);
  if (n === 2 && k === FIRST) k = rotation(n - 1);
  return AXES[k];
}

function attempt(axis, rand) {
  const pool = axis.items.map(([name, value]) => ({ name, value, t: pos(axis, value) }));
  const ranked = pool.slice().sort((a, b) => a.t - b.t);
  // Start from the middle of the range so the first placement is a real question.
  const q = Math.floor(ranked.length / 4);
  const start = ranked[q + Math.floor(rand() * (ranked.length - 2 * q))];
  const run = [start];
  const order = shuffle(pool.filter((c) => c !== start), rand);
  for (let i = 1; i <= MAX_CARDS; i++) {
    // Required separation shrinks geometrically: early cards are easy, late ones tight.
    const gap = axis.gapStart * (axis.gapEnd / axis.gapStart) ** ((i - 1) / (MAX_CARDS - 1));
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
  const axis = axisForDay(n);
  return { n, axis, run: buildRun(axis, n * 2654435761) };
}
