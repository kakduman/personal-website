import { AXES, formatValue } from './data.js?v=20261128191043';
import { dailyPuzzle, dayNumber, msToNextDay, buildRun, MAX_CARDS, PRACTICE } from './daily.js?v=20261128191043';

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

// Local playtesting only: ?day=N previews a future puzzle without touching saved results.
// Ignored on the live site so nobody can peek ahead.
const previewDay = location.hostname.endsWith('korayakduman.com') ? null : +new URLSearchParams(location.search).get('day') || null;
const today = dailyPuzzle(previewDay ?? dayNumber());
const KEY = previewDay ? `pecking-order:preview:${previewDay}` : `pecking-order:v4:${today.n}`;

// results: one entry per dealt card, true = right first time. Score = number right.
let puzzle, practice, line, dealt, over, hot, busy, results, missed;

// OKLCH hue per category (terracotta, blue, pink, green, purple, amber, teal, red).
// Each category carries its own OKLCH hue (set in scripts/build_data.py).
function setHue(axis) { document.documentElement.style.setProperty('--hue', axis.hue ?? 45); }

function showIntro() {
  setHue(today.axis);
  $('intro').hidden = false; $('game').hidden = true;
  $('tag').textContent = `No. ${today.n}`;
  $('introAxis').textContent = today.axis.name;
  $('introEnds').textContent = `${today.axis.low} at the top, ${today.axis.high.toLowerCase()} at the bottom.`;
}

function begin(p, isPractice, saved) {
  setHue(p.axis);
  puzzle = p; practice = isPractice; over = null; hot = null; busy = false;
  line = [p.run[0]];
  dealt = 1; results = []; missed = new Set();
  $('intro').hidden = true; $('game').hidden = false; $('result').hidden = true;
  $('card').hidden = false;
  $('tag').textContent = isPractice ? 'Practice' : `No. ${p.n}`;
  $('axisName').textContent = p.axis.name;
  for (const ok of saved?.results ?? []) {
    const card = p.run[dealt++];
    insert(card);
    results.push(ok);
    if (!ok) missed.add(card);
  }
  deal();
}

function insert(card) {
  const i = line.findIndex((c) => c.t > card.t);
  line.splice(i < 0 ? line.length : i, 0, card);
}

function deal() {
  if (dealt > MAX_CARDS || dealt >= puzzle.run.length) return finish();
  const card = puzzle.run[dealt];
  const el = $('card');
  el.innerHTML = `<span class="tagbody"></span><span class="no">Card ${String(dealt).padStart(2, '0')}</span><span class="nm">${card.name}</span>`;
  el.classList.remove('deal'); void el.offsetWidth; el.classList.add('deal');
  showProgress();
  render();
}

function scoreNow() { return results.filter(Boolean).length; }
function showProgress() {
  // While a placement is being shown the card in hand is still the one just played.
  const showing = busy ? results.length : results.length + 1;
  $('progress').textContent = `Card ${Math.min(showing, MAX_CARDS)} of ${MAX_CARDS} · ${scoreNow()} right`;
}

function render(fresh, wrongCard, missSlot) {
  const el = $('line');
  el.classList.toggle('locked', !!over);
  const a = puzzle.axis, n = line.length;
  const parts = [];
  for (let i = 0; i <= n; i++) {
    const label = i === 0 ? `▲ ${a.less} than ${line[0].name}`
      : i === n ? `▼ ${a.more} than ${line[n - 1].name}` : '';
    parts.push(`<div class="slot${i === missSlot ? ' miss' : ''}" data-i="${i}" data-label="${i === missSlot ? 'you put it here' : label}"></div>`);
    if (i < n) {
      const c = line[i];
      const cls = (c === wrongCard ? ' wrong' : c === fresh ? ' fresh' : '') + (missed.has(c) ? ' missed' : '');
      parts.push(`<div class="card${cls}" style="--i:${i};--n:${Math.max(1, n - 1)}"><div class="tag"><span class="n">${c.name}</span><span class="v">${formatValue(a.fmt, c.value)}</span></div></div>`);
    }
  }
  el.innerHTML = parts.join('');
  fitLine();
}

// Share the line's height between cards and gaps so nothing ever runs off screen.
// A tap picks the nearest gap anywhere on the line, so thin gaps still play fine.
function fitLine() {
  const el = $('line');
  const cards = el.querySelectorAll('.card').length;
  const slots = el.querySelectorAll('.slot:not([hidden])').length;
  const shown = over ? el.querySelectorAll('.slot.miss').length : slots;
  // Gaps are bars between cards, about half a card's height.
  const gap = 3;
  const room = el.clientHeight - 6 - gap * (cards + shown - 1);
  const unit = room / (cards + 0.5 * shown);
  const cardH = Math.max(14, Math.min(44, unit));
  const slotH = Math.max(10, Math.min(22, unit * 0.5));
  el.style.setProperty('--gap', `${gap}px`);
  el.style.setProperty('--card-h', `${cardH}px`);
  el.style.setProperty('--slot-h', `${slotH}px`);
  el.style.setProperty('--card-f', `${Math.max(10, Math.min(16, cardH * 0.42))}px`);
  el.classList.toggle('dense', slotH < 15);
}
addEventListener('resize', () => { if (puzzle) fitLine(); });

function slotAt(y) {
  let best = 0, dist = Infinity;
  for (const s of $('line').querySelectorAll('.slot')) {
    const r = s.getBoundingClientRect();
    const d = Math.abs((r.top + r.bottom) / 2 - y);
    if (d < dist) { dist = d; best = +s.dataset.i; }
  }
  return best;
}

function setHot(i) {
  hot = i;
  for (const s of $('line').querySelectorAll('.slot')) s.classList.toggle('hot', +s.dataset.i === i);
}

function place(i) {
  if (over || busy) return;
  const card = puzzle.run[dealt];
  const ok = (i === 0 || line[i - 1].t < card.t) && (i === line.length || card.t < line[i].t);
  busy = true;
  dealt++;
  results.push(ok);
  save();
  if (ok) {
    line.splice(i, 0, card);
    $('card').insertAdjacentHTML('beforeend', '<span class="stamp">Placed</span>');
    render(card);
  } else {
    // A miss just doesn't score; the card drops into its real place so the line stays sorted.
    missed.add(card);
    insert(card);
    const at = line.indexOf(card);
    $('card').insertAdjacentHTML('beforeend', '<span class="stamp lose">Miss</span>');
    render(null, card, i > at ? i + 1 : i);
  }
  showProgress();
  setTimeout(() => { busy = false; deal(); }, ok ? 550 : 1300);
}

function save() {
  if (!practice) store.set(KEY, { results });
}

function finish() {
  over = 'done';
  const right = results.filter(Boolean).length, wrong = results.length - right;
  const score = right;
  render();
  $('card').hidden = true; $('result').hidden = false;
  $('progress').textContent = '';
  const prize = ribbon(score);
  $('rosette').className = `tier-${prize.cls}`;
  $('score').textContent = score;
  $('resultLine').textContent = prize.name;
  $('resultSub').textContent = wrong === 0 ? `All ${MAX_CARDS} placed right.` : `${right} of ${MAX_CARDS} right. Misses are marked ✕.`;
  $('share').hidden = practice;
  $('share').textContent = 'Share';
  $('practice').textContent = practice ? 'Another practice' : 'Practice round';
  $('next').textContent = practice ? '' : nextText();
  fitLine(); // the result panel is taller than the card it replaces
}

function ribbon(score) {
  if (score >= MAX_CARDS) return { cls: 'top', name: 'Perfect order' };
  if (score >= 8) return { cls: 'high', name: 'Sharp' };
  if (score >= 5) return { cls: 'mid', name: 'Solid' };
  if (score >= 3) return { cls: 'low', name: 'Shaky' };
  return { cls: 'min', name: 'Rough day' };
}

function nextText() {
  const m = Math.ceil(msToNextDay() / 60000);
  return `Next order in ${Math.floor(m / 60)}h ${m % 60}m.`;
}

function shareText() {
  // One square per card in the order dealt, so friends can see which ones you missed.
  const squares = results.map((ok) => (ok ? '🟩' : '🟥')).join('');
  return `Pecking Order #${puzzle.n}: ${puzzle.axis.name}\n${scoreNow()}/${MAX_CARDS} ${squares}\n${location.origin}${location.pathname}`;
}

let lastPractice = null;
function startPractice() {
  const seed = Math.floor(Math.random() * 2 ** 31);
  // Practice-only categories, never the same one twice in a row.
  const choices = PRACTICE.length > 1 ? PRACTICE.filter((a) => a !== lastPractice) : PRACTICE.length ? PRACTICE : AXES;
  const axis = choices[seed % choices.length];
  lastPractice = axis;
  begin({ n: 0, axis, run: buildRun(axis, seed) }, true);
}

// Tapping anywhere on the line picks the nearest gap, so targets stay big as the line grows.
const lineEl = $('line');
// Only a deliberate one-finger tap places a card. A second finger (a pinch, the iOS tab
// switcher gesture), a cancelled touch, or a finger that moves (a swipe) voids it, so
// gestures never place cards.
const SWIPE_PX = 12;
const fingers = new Set();
let tapId = null, voided = false, downX = 0, downY = 0;
const reset = () => { if (fingers.size === 0) { tapId = null; voided = false; } };
lineEl.addEventListener('pointerdown', (e) => {
  fingers.add(e.pointerId);
  if (fingers.size > 1) { voided = true; setHot(null); return; }
  if (over || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
  tapId = e.pointerId; voided = false; downX = e.clientX; downY = e.clientY;
  try { lineEl.setPointerCapture(e.pointerId); } catch { /* not capturable; the tap still works */ }
  setHot(slotAt(e.clientY));
});
lineEl.addEventListener('pointermove', (e) => {
  if (over || busy || voided) return;
  if (e.pointerId === tapId && Math.hypot(e.clientX - downX, e.clientY - downY) > SWIPE_PX) {
    voided = true; setHot(null); return; // it's a swipe, not a tap
  }
  // A mouse previews the gap it hovers over; a finger only highlights where it landed.
  if (e.pointerType === 'mouse' && tapId === null) setHot(slotAt(e.clientY));
});
lineEl.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') setHot(null); });
lineEl.addEventListener('pointerup', (e) => {
  fingers.delete(e.pointerId);
  const ok = e.pointerId === tapId && !voided && !over && document.visibilityState === 'visible';
  if (e.pointerId === tapId) tapId = null;
  if (ok) place(slotAt(e.clientY)); else if (fingers.size === 0) setHot(null);
  reset();
});
lineEl.addEventListener('pointercancel', (e) => {
  fingers.delete(e.pointerId);
  if (e.pointerId === tapId) { tapId = null; voided = true; }
  setHot(null);
  reset();
});

$('start').addEventListener('click', () => begin(today, false));
$('practiceIntro').addEventListener('click', startPractice);
$('practice').addEventListener('click', startPractice);
$('share').addEventListener('click', async () => {
  const text = shareText();
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
    else { await copy(text); $('share').textContent = 'Copied'; }
  } catch { /* cancelled */ }
});

// navigator.clipboard only exists on https or localhost; over plain http on a LAN fall back.
async function copy(text) {
  try { if (navigator.clipboard && isSecureContext) return await navigator.clipboard.writeText(text); } catch { /* fall back */ }
  const t = document.createElement('textarea');
  t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
}

const saved = store.get(KEY);
if (saved) begin(today, false, saved); else showIntro();
