// Outside: a puzzle game played with the browser, not in it.
// Static, no build, no network. Progress lives in localStorage.

import { parts } from './levels.js';

const KEY = 'outside.v2';
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const TAB = Math.random().toString(36).slice(2);
const query = new URLSearchParams(location.search);
const HINTS = query.has('hints');
// The game's own address, without the separate page one level lives on.
const BASE = location.pathname.replace(/cellar(\.html)?$/, '');
const onPage = (level) => !level.page || location.pathname !== BASE;

const levels = parts.flatMap((p, part) =>
  p.levels.map((l, i) => ({ ...l, part, i, hue: p.hue + i * 9 })));
const indexOf = (id) => levels.findIndex((l) => l.id === id);

const byId = (id) => document.getElementById(id);
const root = document.documentElement;
const stage = byId('stage');
const counter = byId('counter');
const hintBtn = byId('hint');
const hintText = byId('hint-text');
const restartBtn = byId('restart');
const typedEl = byId('typed');
const toastEl = byId('toast');
const map = byId('map');
const paper = byId('paper');

/* ---------- state ---------- */

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => {
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {}
};

function fresh() {
  return { run: Date.now(), at: levels[0].id, done: [], hints: 0, seconds: 0 };
}
function read(k) {
  try { return JSON.parse(get(k)); } catch { return null; }
}
function load() {
  const s = read(KEY);
  if (s && Array.isArray(s.done)) {
    const now = (id) => ({ theatre: 'theater', parcel: 'package', post: 'mail' }[id] || id);
    s.at = now(s.at);
    s.done = s.done.map(now).filter((id) => indexOf(id) >= 0);
    // An unknown level, or an ending reached before more levels were added.
    if (indexOf(s.at) < 0) s.at = nextFrom(0, s.done);
    return s;
  }
  // Carry over progress from the first version of the game.
  const old = read('outside.v1');
  const s2 = fresh();
  if (old && old.level > 0) {
    s2.done = ['wide', 'circle', 'more', 'hands', 'lines', 'title', 'look', 'closer', 'url',
      'back', 'two', 'hungry', 'paper', 'under'].slice(0, old.level);
    s2.at = nextFrom(0, s2.done);
  }
  return s2;
}
const save = () => set(KEY, JSON.stringify(state));

// The next unsolved level at or after index i, wrapping round to any skipped.
function nextFrom(i, done) {
  for (let k = 0; k < levels.length; k++) {
    const l = levels[(i + k) % levels.length];
    if (!done.includes(l.id)) return l.id;
  }
  return 'end';
}
const left = (p) => parts[p].levels.filter((l) => !state.done.includes(l.id)).length;
// A part opens once the one before it has at most one level left.
function isOpen(p) {
  for (let k = 0; k < p; k++) if (left(k) > 1) return false;
  return true;
}
const canPlay = (l) => state.done.includes(l.id) || isOpen(l.part);

const tile = (p) => left(p) === 0
  ? `<span class="tile">${parts[p].letter}</span>` : '<span class="tile empty"></span>';
const lettersHtml = (act) => parts.map((p, i) => (p.letter && p.act === act ? tile(i) : '')).join('');

let state = load();
let ctx = null;
let solved = false;
let hintsShown = 0;
let want = '';
let buffer = '';
let token = 0;       // cancels a pending advance when the screen is redrawn
let boot = true;
let returned = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';

/* ---------- helpers ---------- */

function makeCtx() {
  const undo = [];
  return {
    on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      undo.push(() => target.removeEventListener(type, fn, opts));
    },
    every(ms, fn) {
      const id = setInterval(fn, ms);
      undo.push(() => clearInterval(id));
    },
    cleanup(fn) { undo.push(fn); },
    end() { undo.splice(0).forEach((fn) => fn()); },
  };
}

let toastTimer = 0;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), 1800);
}

function setUrl(n, extra = '') {
  const q = [HINTS && 'hints', extra].filter(Boolean).join('&');
  const url = (levels[n - 1]?.page ? location.pathname : BASE) + (q ? '?' + q : '') + (n ? '#' + n : '');
  if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
}

/* ---------- flow ---------- */

function clear(cls) {
  token++;
  ctx?.end();
  ctx = makeCtx();
  solved = false;
  hintsShown = 0;
  want = '';
  buffer = '';
  paper.textContent = 'Nothing to see on paper. Not on this level.';
  document.title = 'Outside';
  hintText.textContent = '';
  hintBtn.textContent = 'Hint';
  hintBtn.hidden = true;
  resetRestart();
  closeMap();
  stage.className = 'stage ' + cls;
  stage.innerHTML = '';
}

function render() {
  if (state.at === 'end') return renderEnd();
  const n = indexOf(state.at) + 1;
  const level = levels[n - 1];
  if (!onPage(level)) {
    save();
    location.replace(BASE.replace(/[^/]*$/, '') + level.page + '.html' + (HINTS ? '?hints' : '') + '#' + n);
    return;
  }
  clear('lv-' + level.id);
  root.style.setProperty('--h', level.hue);
  setUrl(n);
  counter.textContent = `${parts[level.part].name} · ${level.i + 1} of ${parts[level.part].levels.length}`;
  hintBtn.hidden = !HINTS;
  const wasBoot = boot;
  boot = false;
  level.mount(stage, ctx, {
    solve, toast, get, set, query, n, base: BASE,
    tab: TAB,
    want: (w) => { want = w; },
    paper: (t) => { paper.textContent = t; },
    setUrl: (extra) => setUrl(n, extra),
    mapOpen: () => !map.hidden,
    letters: () => lettersHtml(parts[level.part].act),
    returned: () => returned,
  }, wasBoot);
}

function solve() {
  if (solved || state.at === 'end') return;
  const i = indexOf(state.at);
  const level = levels[i];
  const partWasDone = left(level.part) === 0;
  clear('reply');
  solved = true;
  if (!state.done.includes(level.id)) state.done.push(level.id);
  save();
  stage.innerHTML = `<p class="clue">${level.reply}</p>`;
  const mine = token;
  const later = (ms, fn) => setTimeout(() => { if (mine === token) fn(); }, ms);
  later(2000, () => {
    const next = nextFrom(i + 1, state.done);
    const go = () => { state.at = next; save(); render(); };
    const won = !partWasDone && left(level.part) === 0 && parts[level.part].letter;
    const moved = next !== 'end' && levels[indexOf(next)].part !== level.part;
    if (!won && !moved) return go();
    stage.className = 'stage card';
    stage.innerHTML =
      (won ? `<div class="tiles">${lettersHtml(parts[level.part].act)}</div><p class="sub">${parts[level.part].name}: complete</p>` : '') +
      (moved ? `<p class="clue">${parts[levels[indexOf(next)].part].name}</p><p class="sub">${parts[levels[indexOf(next)].part].note || ''}</p>` : '');
    if (moved) root.style.setProperty('--h', levels[indexOf(next)].hue);
    later(2600, go);
  });
}

function renderEnd() {
  clear('end');
  root.style.setProperty('--h', 80);
  history.replaceState(null, '', BASE + (HINTS ? '?hints' : ''));
  counter.textContent = 'All levels';
  const mins = Math.max(1, Math.round(state.seconds / 60));
  const time = `${mins} minute${mins === 1 ? '' : 's'}`;
  const hints = `${state.hints} hint${state.hints === 1 ? '' : 's'}`;
  stage.innerHTML = `
    <div class="words">${['OUTSIDE', 'WORLD'].map((w) => `<div class="tiles">${[...w].map((l) => `<span class="tile">${l}</span>`).join('')}</div>`).join('')}</div>
    <p class="clue">That’s all ${levels.length}. Go outside.</p>
    <p class="stats">${HINTS ? `${time} · ${hints}` : time}</p>
    <div class="row"><button id="copy" type="button">Copy result</button><button id="again" type="button">Play again</button></div>`;
  byId('copy').onclick = async (e) => {
    const text = `Outside: all ${levels.length} levels in ${time}${HINTS ? ', ' + hints : ''}.\n${location.origin}${BASE}`;
    try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; }
    catch { e.target.textContent = 'Could not copy'; }
  };
  byId('again').onclick = restart;
}

function restart() {
  state = fresh();
  save();
  render();
}

/* ---------- map ---------- */

function openMap() {
  map.innerHTML = '<div class="map-in"><button class="close" type="button">Close</button>' + parts.map((p, pi) => {
    const open = isOpen(pi);
    return `<div class="part ${open ? '' : 'locked'}" style="--h:${p.hue}">
      ${p.letter ? tile(pi) : '<span class="tile none"></span>'}
      <h2>${open ? p.name : 'Locked'}</h2>
      <div class="pips">${levels.filter((l) => l.part === pi).map((l) => {
        const done = state.done.includes(l.id);
        const cls = (done ? 'done ' : '') + (l.id === state.at ? 'here' : '');
        return `<button type="button" class="${cls}" data-id="${l.id}" ${canPlay(l) ? '' : 'disabled'}
          aria-label="Level ${indexOf(l.id) + 1}${done ? ', solved' : ''}">${indexOf(l.id) + 1}</button>`;
      }).join('')}</div>
    </div>`;
  }).join('') + '</div>';
  map.hidden = false;
  counter.setAttribute('aria-expanded', 'true');
}
function closeMap() {
  map.hidden = true;
  counter.setAttribute('aria-expanded', 'false');
}
counter.onclick = () => (map.hidden ? openMap() : closeMap());
map.onclick = (e) => {
  const id = e.target.closest('[data-id]')?.dataset.id;
  if (id) { state.at = id; save(); render(); }
  else if (e.target === map || e.target.closest('.close')) closeMap();
};

/* ---------- chrome ---------- */

hintBtn.onclick = () => {
  const level = levels[indexOf(state.at)];
  if (!HINTS || !level || solved || hintsShown >= level.hints.length) return;
  hintText.textContent = level.hints[hintsShown++];
  state.hints++;
  save();
  hintBtn.textContent = 'Another hint';
  hintBtn.hidden = hintsShown >= level.hints.length;
};

let restartArmed = 0;
function resetRestart() {
  clearTimeout(restartArmed);
  restartArmed = 0;
  restartBtn.textContent = 'Start over';
}
restartBtn.onclick = () => {
  if (restartArmed) return restart();
  restartBtn.textContent = 'Sure? Click again';
  restartArmed = setTimeout(resetRestart, 3000);
};

// Typing: no input box, the page just listens.
let typedTimer = 0;
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !map.hidden) {
    // Let the level's own listener see that the map was open first.
    setTimeout(closeMap);
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
  if (e.target.closest?.('input:not([readonly]), textarea:not([readonly])')) return;
  if (solved || state.at === 'end') return;
  buffer = (buffer + e.key).slice(-12);
  typedEl.textContent = buffer;
  typedEl.classList.add('on');
  clearTimeout(typedTimer);
  typedTimer = setTimeout(() => { typedEl.classList.remove('on'); buffer = ''; }, 1500);
  if (want && buffer.toLowerCase().endsWith(want)) solve();
});

// The address always names the level. Only one level lets you edit it.
window.addEventListener('hashchange', () => {
  const n = parseInt(location.hash.slice(1), 10);
  const here = indexOf(state.at) + 1;
  if (solved || state.at === 'end' || n === here) return;
  if (state.at === 'url' && n === here + 1) return solve();
  setUrl(here);
  if (Number.isFinite(n)) toast('Nice try.');
});

// A dropped file must never navigate the tab away from the game.
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());

// Keep tabs of the same game in step.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  const other = load();
  const jump = other.run !== state.run || (other.at !== state.at && !solved);
  state = { ...other, seconds: Math.max(other.seconds, other.run === state.run ? state.seconds : 0) };
  if (jump) render();
});

// A page the browser kept frozen and brought back: treat it as a new visit.
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  state = load();
  boot = returned = true;
  render();
});

// Time played, counted only while the game is on screen.
setInterval(() => {
  if (document.hidden || state.at === 'end') return;
  state.seconds++;
  if (state.seconds % 10 === 0 && document.hasFocus()) save();
}, 1000);

// Local testing only: ?level=7 or ?level=soup jumps straight to a level.
if (LOCAL && query.has('level')) {
  const v = query.get('level');
  const l = levels[/^\d+$/.test(v) ? v - 1 : indexOf(v)];
  if (l) { state.at = l.id; save(); }
  else if (v === 'end') { state.at = 'end'; }
}

render();
