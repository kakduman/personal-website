// Every level. mount(el, c, g) draws it and wires it up:
//   c.on / c.every / c.cleanup  are undone when the level ends
//   g.solve()                   finishes the level
//   g.want(word)                finishes it when the word is typed
// `page` names a separate html file the level lives on. cellar.html is index.html
// plus the comment, so nobody meets the comment before they're sent to look.
// `boot` is true only for the first level drawn after a page load.

import { more } from './act2.js';

const $ = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content;
};
const cmd = (e, key) => (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === key;
const squareness = () => Math.abs(innerWidth - innerHeight) / Math.max(innerWidth, innerHeight);

// Call test every 100ms; solve once it has been true for `ms`.
function hold(c, g, test, ms) {
  let since = 0;
  c.every(100, () => {
    if (!test()) { since = 0; return; }
    since ||= Date.now();
    if (Date.now() - since >= ms) g.solve();
  });
}

// Talk to other tabs of the game. Hidden tabs have slow timers, so they
// answer questions rather than announce themselves.
function channel(c, onMessage) {
  const bc = new BroadcastChannel('outside');
  bc.onmessage = (e) => onMessage(e.data);
  c.cleanup(() => bc.close());
  return (msg) => bc.postMessage(msg);
}

// Where the page's top left corner sits on the physical screen.
const pageOrigin = () => ({
  x: screenX + (outerWidth - innerWidth) / 2,
  y: screenY + (outerHeight - innerHeight),
});

function frames(c, fn) {
  let id = requestAnimationFrame(function tick(t) { id = requestAnimationFrame(tick); fn(t); });
  c.cleanup(() => cancelAnimationFrame(id));
}

const FILLER = `apple river window paper garden candle morning basket winter pocket ladder
butter summer kitchen pencil orange blanket street yellow button corner letter market pillow
silver tunnel violet carpet island jacket kettle lemon mirror needle onion parcel quiet ribbon
saddle teapot umbrella valley walnut anchor bridge copper dinner engine feather gravel hammer
insect jigsaw kitten lantern meadow napkin oyster pepper quilt rocket sandal ticket velvet
whistle zipper almond biscuit cobweb donkey evening fabric ginger harvest`.split(/\s+/);

export const parts = [
  /* ------------------------------------------------ 1 */
  {
    name: 'The window', hue: 80, letter: 'T', act: 1,
    levels: [
      {
        id: 'wide', reply: 'Snug.',
        hints: ['The window is the problem.', 'Drag the edge of the browser window to make it narrower.'],
        mount(el, c, g) {
          el.append($('<p class="clue spread">' +
            [...'TOO WIDE'].map((ch) => `<span>${ch === ' ' ? '&nbsp;' : ch}</span>`).join('') + '</p>'));
          hold(c, g, () => innerWidth <= 560, 400);
        },
      },
      {
        id: 'circle', reply: 'Round enough.',
        hints: ['The shape copies the window.', 'Resize the window until it is as tall as it is wide.'],
        mount(el, c, g) {
          el.append($('<div class="oval"></div><p class="sub">Make it a circle.</p>'));
          const oval = el.querySelector('.oval');
          const round = () => squareness() <= 0.025;
          c.every(100, () => oval.classList.toggle('round', round()));
          hold(c, g, round, 600);
        },
      },
      {
        id: 'more', reply: 'Plenty.',
        hints: ['It wants a bigger window.', 'Make the window fill the whole screen.'],
        mount(el, c, g) {
          el.append($('<p class="clue grow">More.</p><p class="meter"></p>'));
          const meter = el.querySelector('.meter');
          const cover = () => Math.min(1,
            ((outerWidth || innerWidth) * (outerHeight || innerHeight)) / (screen.availWidth * screen.availHeight));
          const draw = () => {
            const v = cover();
            el.style.setProperty('--cov', v.toFixed(3));
            meter.textContent = Math.round(v * 100) + '%';
          };
          draw();
          c.every(100, draw);
          c.cleanup(() => el.style.removeProperty('--cov'));
          hold(c, g, () => cover() >= 0.96, 400);
        },
      },
      {
        id: 'shake', reply: 'Look at it go.',
        hints: ['What do you do with a snow globe?', 'Grab the window by its top bar and shake it from side to side. It can’t be full screen.'],
        mount(el, c, g) {
          el.append($('<canvas class="globe" width="520" height="520"></canvas><p class="clue">It never snows in here.</p>'));
          const cv = el.querySelector('canvas');
          const x = cv.getContext('2d');
          const R = 220, O = 260;
          const flakes = Array.from({ length: 130 }, () => {
            const a = Math.PI * (0.22 + Math.random() * 0.56);
            const r = R * (0.86 + Math.random() * 0.1);
            return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, s: 3 + Math.random() * 4 };
          });
          let px = screenX, py = screenY, dir = 0, turns = [];
          frames(c, () => {
            const cap = (v) => Math.max(-60, Math.min(60, v));
            const dx = cap(screenX - px), dy = cap(screenY - py);
            px = screenX; py = screenY;
            const push = Math.abs(dy) > Math.abs(dx) ? dy : dx;
            if (Math.abs(push) > 3 && Math.sign(push) !== dir) {
              dir = Math.sign(push);
              turns.push(Date.now());
            }
            turns = turns.filter((t) => Date.now() - t < 2500);
            if (turns.length >= 6) g.solve();
            for (const f of flakes) {
              if (dx || dy) {
                f.vx += -dx * 0.12 * Math.random() + (Math.random() - 0.5) * 2;
                f.vy += -Math.abs(dx + dy) * 0.16 * Math.random();
              }
              f.vy += 0.05;
              f.vx *= 0.96; f.vy *= 0.96;
              f.x += f.vx; f.y += f.vy;
              const d = Math.hypot(f.x, f.y);
              if (d > R * 0.95) {
                f.x *= R * 0.95 / d; f.y *= R * 0.95 / d;
                f.vx *= 0.4; f.vy *= -0.2;
              }
            }
            const css = getComputedStyle(document.documentElement);
            const ink = css.getPropertyValue('--ink'), line = css.getPropertyValue('--line'), acc = css.getPropertyValue('--accent');
            x.clearRect(0, 0, 520, 520);
            x.fillStyle = line;
            x.beginPath(); x.arc(O, O, R, 0, 7); x.fill();
            x.fillStyle = ink;
            x.beginPath(); x.moveTo(O - 70, O + 120); x.lineTo(O - 70, O + 10); x.lineTo(O, O - 60); x.lineTo(O + 70, O + 10); x.lineTo(O + 70, O + 120); x.fill();
            x.fillStyle = acc;
            x.fillRect(O - 18, O + 50, 36, 70);
            x.fillStyle = '#fff';
            for (const f of flakes) { x.beginPath(); x.arc(O + f.x, O + f.y, f.s, 0, 7); x.fill(); }
            x.strokeStyle = ink; x.lineWidth = 10;
            x.beginPath(); x.arc(O, O, R, 0, 7); x.stroke();
          });
        },
      },
      {
        id: 'star', reply: 'Got it.',
        hints: ['The star doesn’t move. You do.', 'Make the window smaller, then drag it across your screen until the star sits in the ring.'],
        mount(el, c, g) {
          el.append($('<div class="sky"></div><div class="aim"></div><p class="clue low">Put the star in the middle.</p>'));
          const sky = el.querySelector('.sky');
          const left = screen.availLeft || 0, top = screen.availTop || 0;
          const W = screen.availWidth, H = screen.availHeight;
          const o = pageOrigin();
          const star = {
            x: left + W * (o.x + innerWidth / 2 > left + W / 2 ? 0.25 : 0.75),
            y: top + H * 0.62,
          };
          let html = '';
          for (let i = 0; i < 160; i++) {
            const s = 2 + Math.random() * 4;
            html += `<i style="left:${left + Math.random() * W}px;top:${top + Math.random() * H}px;width:${s}px;height:${s}px"></i>`;
          }
          sky.innerHTML = html + `<b style="left:${star.x}px;top:${star.y}px">★</b>`;
          const at = () => {
            const p = pageOrigin();
            return { x: star.x - p.x, y: star.y - p.y, ox: -p.x, oy: -p.y };
          };
          frames(c, () => { const p = at(); sky.style.transform = `translate(${p.ox}px, ${p.oy}px)`; });
          hold(c, g, () => { const p = at(); return Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2) < 48; }, 500);
        },
      },
    ],
  },
  /* ------------------------------------------------ 2 */
  {
    name: 'The page', hue: 150, letter: 'E', act: 1,
    levels: [
      {
        id: 'lines', reply: 'There you are.',
        hints: ['Something is written in the gap, in ink the color of the page.', 'Drag across the text to select it.'],
        mount(el, c, g) {
          el.append($('<p class="clue lines">Read between<br><span class="gap">there you are</span><br>the lines.</p>'));
          let done = false;
          c.on(document, 'selectionchange', () => {
            if (done || !String(getSelection()).toLowerCase().includes('there you are')) return;
            done = true;
            const id = setTimeout(g.solve, 900);
            c.cleanup(() => clearTimeout(id));
          });
          c.cleanup(() => getSelection().removeAllRanges());
        },
      },
      {
        id: 'hands', reply: 'Thank you.',
        hints: ['It wants the pointer gone.', 'Move the mouse off the page entirely and keep it away for three seconds.'],
        mount(el, c, g) {
          el.append($('<p class="clue">Hands off.</p><div class="ring"></div>'));
          const ring = el.querySelector('.ring');
          let away = 0;
          c.on(document.documentElement, 'mouseleave', () => { away = Date.now(); });
          c.on(document.documentElement, 'mouseenter', () => { away = 0; });
          c.every(50, () => {
            const p = away ? Math.min(1, (Date.now() - away) / 3000) : 0;
            ring.style.setProperty('--p', p.toFixed(3));
            if (p >= 1) g.solve();
          });
        },
      },
      {
        id: 'button', reply: 'That’s the one.',
        hints: ['Your mouse has more than one button too.', 'Right-click it.'],
        mount(el, c, g) {
          el.append($('<button class="big" type="button">Wrong button</button>'));
          const b = el.querySelector('button');
          c.on(b, 'click', (e) => {
            if (e.ctrlKey) return;
            b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
          });
          c.on(b, 'contextmenu', (e) => { e.preventDefault(); g.solve(); });
        },
      },
      {
        id: 'needle', reply: 'Good eyes. Or good shortcuts.',
        hints: ['You don’t have to read it all.', 'Use your browser’s Find (Ctrl or Cmd with F) to look for “marmalade”, then type the word after it.'],
        mount(el, c, g) {
          const words = Array.from({ length: 5200 }, () => FILLER[Math.floor(Math.random() * FILLER.length)]);
          words.splice(3300 + Math.floor(Math.random() * 900), 0, 'marmalade', 'otter');
          el.append($(`<p class="clue small">Type the word that comes after marmalade.</p><div class="wall" tabindex="-1">${words.join(' ')}</div>`));
          g.want('otter');
        },
      },
      {
        id: 'closer', reply: 'That’s better. Ctrl or Cmd with 0 puts it back.',
        hints: ['It is very small. Make it bigger.', 'Zoom the page in: Ctrl or Cmd with the plus key, several times.'],
        mount(el, c, g) {
          el.append($('<p class="speck">Closer. Closer still.</p>'));
          const read = () => ({ dpr: devicePixelRatio || 1, ratio: outerWidth && innerWidth ? outerWidth / innerWidth : 1 });
          const base = read();
          hold(c, g, () => {
            const now = read();
            const pinch = window.visualViewport ? visualViewport.scale : 1;
            return Math.max(now.dpr / base.dpr, now.ratio / base.ratio, pinch) >= 1.95;
          }, 300);
        },
      },
      {
        id: 'wait', reply: 'Beautifully done.',
        hints: ['It means it.', 'Let go of the mouse and keyboard for twelve seconds.'],
        mount(el, c, g) {
          el.append($('<p class="clue">Do nothing.</p><div class="ring"></div><button type="button">Skip</button>'));
          const ring = el.querySelector('.ring');
          let still = Date.now();
          for (const t of ['mousemove', 'mousedown', 'keydown', 'wheel', 'resize', 'blur']) c.on(window, t, () => { still = Date.now(); });
          c.every(50, () => {
            if (document.hidden) still = Date.now();
            const p = Math.min(1, (Date.now() - still) / 12000);
            ring.style.setProperty('--p', p.toFixed(3));
            if (p >= 1) g.solve();
          });
        },
      },
    ],
  },
  /* ------------------------------------------------ 3 */
  {
    name: 'The keys', hue: 25, letter: 'O', act: 1,
    levels: [
      {
        id: 'cage', reply: 'Free.',
        hints: ['There’s a key for this, in the corner.', 'Press Escape.'],
        mount(el, c, g) {
          el.append($('<div class="cage"><i></i></div><p class="clue">How do I get out of here?</p>'));
          c.on(window, 'keydown', (e) => { if (e.key === 'Escape' && !g.mapOpen()) g.solve(); });
        },
      },
      {
        id: 'save', reply: 'Saved.',
        hints: ['You do this to documents all the time.', 'Press Ctrl or Cmd with S.'],
        mount(el, c, g) {
          el.append($('<div class="sea"><i></i><b></b></div><p class="clue">Save me!</p>'));
          c.on(window, 'keydown', (e) => { if (cmd(e, 's')) { e.preventDefault(); g.solve(); } });
        },
      },
      {
        id: 'shout', reply: 'OH, HELLO! NO NEED TO SHOUT.',
        hints: ['Say it louder.', 'Type HELLO in capital letters.'],
        mount(el, c, g) {
          el.append($('<p class="clue">I’m a little deaf. Say hello.</p><p class="sub">&nbsp;</p>'));
          const sub = el.querySelector('.sub');
          let said = '';
          c.on(window, 'keydown', (e) => {
            if (e.metaKey || e.ctrlKey || e.key.length !== 1) return;
            said = (said + e.key).slice(-5);
            if (said === 'HELLO') g.solve();
            else if (said.toLowerCase() === 'hello') sub.textContent = 'Sorry? Didn’t catch that.';
          });
        },
      },
      {
        id: 'vase', reply: 'Good as new.',
        hints: ['Take it back.', 'Undo it: Ctrl or Cmd with Z.'],
        mount(el, c, g) {
          el.append($(`<svg class="vase" viewBox="-110 -110 220 220" aria-hidden="true">
            <path d="M-30-90 L10-90 L-8-40 L-24-48 Z"/><path d="M10-90 L30-90 L24-48 L-8-40 Z"/>
            <path d="M-24-48 L-8-40 L-14 20 L-60 10 Q-58-28-24-48 Z"/><path d="M-8-40 L24-48 Q58-28 60 10 L-14 20 Z"/>
            <path d="M-60 10 L-14 20 L0 90 L-30 90 Q-58 50-60 10 Z"/><path d="M-14 20 L60 10 Q58 50 30 90 L0 90 Z"/>
          </svg><p class="clue">&nbsp;</p>`));
          const vase = el.querySelector('svg'), clue = el.querySelector('.clue');
          let broken = false;
          const id = setTimeout(() => { broken = true; vase.classList.add('broken'); clue.textContent = 'Oh no. I take it back!'; }, 1100);
          c.cleanup(() => clearTimeout(id));
          c.on(window, 'keydown', (e) => {
            if (!broken || !cmd(e, 'z')) return;
            e.preventDefault();
            broken = false;
            vase.classList.remove('broken');
            const t = setTimeout(g.solve, 800);
            c.cleanup(() => clearTimeout(t));
          });
        },
      },
      {
        id: 'blind', reply: 'No mouse required.',
        hints: ['You can get around a page without a mouse.', 'Press Tab until a button appears, then press Enter.'],
        mount(el, c, g) {
          el.append($('<p class="clue">There’s a button here your mouse can’t find.</p><input class="ghostly" readonly value="Press me" aria-label="Press me">'));
          c.on(el.querySelector('input'), 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.solve(); }
          });
        },
      },
      {
        id: 'stone', reply: 'Heavier than it looks.',
        hints: ['How do you usually move words around?', 'Select “a small stone” and copy it, then paste.'],
        mount(el, c, g) {
          el.append($('<div class="shelves"><span class="shelf pick">a small stone</span><span class="shelf"></span></div><p class="clue">Put it on the other shelf.</p>'));
          const got = (t) => { if (/small\s+stone/i.test(t || '')) g.solve(); };
          c.on(document, 'paste', (e) => got(e.clipboardData?.getData('text')));
          c.on(window, 'drop', (e) => got(e.dataTransfer?.getData('text')));
          c.cleanup(() => getSelection().removeAllRanges());
        },
      },
    ],
  },
  /* ------------------------------------------------ 4 */
  {
    name: 'The tab', hue: 300, letter: 'S', act: 1,
    levels: [
      {
        id: 'title', reply: 'Plum. Good.',
        hints: ['Look up. Higher than the page.', 'Read the title on the browser tab, then type the word.'],
        mount(el, c, g) {
          el.append($('<p class="clue">The answer isn’t on this page.</p>'));
          document.title = 'type the word plum';
          g.want('plum');
        },
      },
      {
        id: 'look', reply: 'Much better.',
        hints: ['It can tell when it is being watched.', 'Switch to another tab for five seconds, then come back.'],
        mount(el, c, g) {
          el.append($('<p class="clue">Don’t look.</p>'));
          let gone = 0;
          const tick = () => {
            if (!gone) return;
            const left = 5 - Math.floor((Date.now() - gone) / 1000);
            document.title = left > 0 ? `${left}…` : 'OK, come back';
          };
          c.every(250, tick);
          c.on(document, 'visibilitychange', () => {
            if (document.hidden) { gone = Date.now(); tick(); return; }
            const waited = gone ? Date.now() - gone : 0;
            gone = 0;
            document.title = 'Outside';
            if (waited >= 5000) g.solve(); else if (waited) g.toast('Too soon.');
          });
        },
      },
      {
        id: 'gossip', reply: 'You weren’t meant to hear that.',
        hints: ['It says something once you’ve gone.', 'Switch to another tab and read this tab’s title from there. Come back and type it.'],
        mount(el, c, g) {
          el.append($('<p class="clue">I only talk about you behind your back.</p>'));
          c.on(document, 'visibilitychange', () => { document.title = document.hidden ? 'nosy' : 'Outside'; });
          g.want('nosy');
        },
      },
      {
        id: 'again', reply: 'Works every time.',
        hints: ['It’s stuck. What do you do with a stuck page?', 'Reload the page.'],
        mount(el, c, g, boot) {
          const nav = performance.getEntriesByType('navigation')[0];
          let seen = false;
          try { seen = sessionStorage.getItem('outside.again') === '1'; sessionStorage.setItem('outside.again', '1'); } catch {}
          c.cleanup(() => { try { sessionStorage.removeItem('outside.again'); } catch {} });
          if (boot && seen && nav?.type === 'reload') {
            el.append($('<div class="bar"><i style="width:100%"></i></div><p class="clue">Loading… 100%</p>'));
            const id = setTimeout(g.solve, 700);
            c.cleanup(() => clearTimeout(id));
            return;
          }
          el.append($('<div class="bar"><i></i></div><p class="clue">Loading… <span></span></p>'));
          const bar = el.querySelector('i'), pct = el.querySelector('span');
          let v = 0;
          c.every(60, () => {
            v = Math.min(99, v + 1 + Math.random() * 4);
            bar.style.width = v + '%';
            pct.textContent = Math.floor(v) + '%';
          });
        },
      },
      {
        id: 'two', reply: 'Company at last.',
        hints: ['This page wants company of its own kind.', 'Open this same address in a second tab.'],
        mount(el, c, g) {
          el.append($('<div class="dots"><i></i><i class="ghost"></i></div><p class="clue">It takes two.</p>'));
          const say = channel(c, (m) => {
            if (m.id === g.tab) return;
            if (m.t === 'ask') say({ t: 'here', id: g.tab });
            if (m.t === 'ask' || m.t === 'here') g.solve();
          });
          say({ t: 'ask', id: g.tab });
          c.every(1000, () => say({ t: 'ask', id: g.tab }));
        },
      },
      {
        id: 'goodbye', reply: 'You came back!',
        hints: ['Your place is saved. It’s safe to go.', 'Close this tab, then open the game again.'],
        mount(el, c, g, boot) {
          const LEFT = 'outside.left';
          const back = () => {
            const left = +g.get(LEFT) || 0;
            g.set(LEFT, null);
            // A plain reload is back within a moment and doesn't count.
            return left && Date.now() - left > 1500;
          };
          el.append($('<p class="clue">Go on without me. Close the tab on your way out.</p>'));
          if (back() && boot) {
            const id = setTimeout(g.solve, 300);
            c.cleanup(() => clearTimeout(id));
            return;
          }
          c.on(window, 'pagehide', () => g.set(LEFT, String(Date.now())));
        },
      },
    ],
  },
  /* ------------------------------------------------ 5 */
  {
    name: 'The address', hue: 225, letter: 'U', act: 1,
    levels: [
      {
        id: 'url', reply: 'That really should not have worked.',
        hints: ['Look at the very end of the address.', 'Change the number after the # to the next one and press Enter.'],
        mount(el, c, g) {
          el.append($(`<p class="clue">This is level ${g.n}. Level ${g.n + 1} has its own address.</p>`));
        },
      },
      {
        id: 'door', reply: 'After you.',
        hints: ['Something up there says it’s closed.', 'In the address, change door=closed to door=open and press Enter.'],
        mount(el, c, g, boot) {
          const open = boot && g.query.get('door')?.toLowerCase() === 'open';
          el.append($(`<div class="door ${open ? 'open' : ''}"><i></i></div><p class="clue">${open ? 'Open.' : 'The door is closed.'}</p>`));
          if (open) {
            const id = setTimeout(g.solve, 900);
            c.cleanup(() => clearTimeout(id));
          } else {
            g.setUrl('door=closed');
          }
        },
      },
      {
        id: 'back', reply: 'And here we are again.',
        hints: ['Your browser has a button for this.', 'Press the browser’s Back button.'],
        mount(el, c, g, boot) {
          el.append($('<p class="clue">Too far. Go back.</p>'));
          // Browsers may skip the entry added below if the page hasn't been
          // clicked yet, and go back a whole page. That counts too.
          if (boot && g.returned()) {
            const id = setTimeout(g.solve, 300);
            c.cleanup(() => clearTimeout(id));
            return;
          }
          history.pushState({ outside: 'trap' }, '', location.href);
          c.on(window, 'popstate', g.solve);
        },
      },
      {
        id: 'corridor', reply: 'Welcome home.',
        hints: ['You only see the backs of the doors if you go back through them.', 'Go all the way in, then use the browser’s Back button and read a letter in each room. Type the word.'],
        mount(el, c, g) {
          const BACKS = ['E', 'M', 'O', 'H'];
          history.replaceState({ room: 0 }, '', location.href);
          const draw = (room, returning) => {
            el.innerHTML = '';
            document.title = `Room ${room + 1}`;
            if (room === BACKS.length) {
              el.append($('<p class="clue">Dead end. There was writing on the back of every door.</p>'));
            } else if (returning) {
              el.append($(`<div class="door back"><i>${BACKS[room]}</i></div><p class="sub">Room ${room + 1}</p>`));
            } else {
              el.append($(`<button class="door" type="button" aria-label="Go through"><i></i></button><p class="sub">Room ${room + 1}</p>`));
              el.querySelector('button').onclick = () => {
                history.pushState({ room: room + 1 }, '', location.href);
                draw(room + 1, false);
              };
            }
          };
          draw(0, false);
          c.on(window, 'popstate', (e) => draw(e.state?.room ?? 0, true));
          g.want('home');
        },
      },
    ],
  },
  /* ------------------------------------------------ 6 */
  {
    name: 'The desk', hue: 5, letter: 'D', act: 1,
    levels: [
      {
        id: 'hungry', reply: 'Delicious.',
        hints: ['It will eat any file.', 'Drag a file from your computer and drop it on the page. It is not opened or sent anywhere.'],
        mount(el, c, g) {
          el.append($('<div class="mouth"></div><p class="clue">I’m hungry.</p>'));
          chew(el, c, () => g.solve());
        },
      },
      {
        id: 'soup', reply: 'Mmm. Soup.',
        hints: ['It only reads the label.', 'Rename any file so its name includes “soup”, then drop it on the page.'],
        mount(el, c, g) {
          el.append($('<div class="mouth"></div><p class="clue">Still hungry. Soup this time.</p><p class="sub">&nbsp;</p>'));
          const sub = el.querySelector('.sub');
          chew(el, c, (e) => {
            const f = e.dataTransfer?.files?.[0];
            if (!f) sub.textContent = 'That’s not even a file.';
            else if (/soup/i.test(f.name)) g.solve();
            else { sub.textContent = ''; sub.append(`“${f.name}” is not soup.`); }
          });
        },
      },
      {
        id: 'paper', reply: 'No need to waste the ink.',
        hints: ['It wants to leave the screen.', 'Print the page: Ctrl or Cmd with P. You can cancel once the preview opens.'],
        mount(el, c, g) {
          el.append($('<p class="clue">I’d look better on paper.</p>'));
          g.paper('Perfect. That is all it wanted. You can cancel this.');
          let asked = false;
          c.on(window, 'beforeprint', () => { asked = true; });
          c.on(window, 'afterprint', () => { if (asked) g.solve(); });
        },
      },
      {
        id: 'ink', reply: 'Read it and canceled it. Not a drop of ink wasted.',
        hints: ['Paper can say something the screen doesn’t.', 'Open the print preview, read the word there, cancel, and type it.'],
        mount(el, c, g) {
          el.append($('<p class="clue">The printed version is different.</p>'));
          g.paper('The word is: thimble');
          g.want('thimble');
        },
      },
    ],
  },
  /* ------------------------------------------------ 7 */
  {
    name: 'Under the hood', hue: 185, letter: 'I', act: 1,
    levels: [
      {
        id: 'under', reply: 'Now you’re talking to the machine.',
        hints: ['Browsers have built-in tools for developers. One of them shows messages from the page.', 'Open the console (Option+Cmd+J on a Mac, Ctrl+Shift+J on Windows, in Chrome) and do what it says.'],
        mount(el, c, g) {
          el.append($('<p class="clue">I left a message for the developers.</p>'));
          console.log('%cHi, developer. Run next() to go on.', 'font: 700 18px Georgia, serif; padding: 6px 0;');
          window.next = () => { g.solve(); return 'Go right ahead.'; };
          c.cleanup(() => { delete window.next; });
        },
      },
      {
        id: 'source', page: 'cellar', reply: 'You read the comments. Nobody reads the comments.',
        hints: ['Your browser can show you the code a page was made from.', 'View the page source (Ctrl+U, or Option+Cmd+U on a Mac) and read the top.'],
        mount(el, c, g) {
          el.append($('<p class="clue">Every page is made of code. Read mine.</p><p class="sub">There’s a word at the very top of the source.</p>'));
          g.want('copper');
        },
      },
      {
        id: 'broken', reply: 'Fixed it yourself. Nice work.',
        hints: ['The button has been told it’s disabled.', 'Right-click it, choose Inspect, delete the word “disabled” from the button, then click it.'],
        mount(el, c, g) {
          el.append($('<button class="big" type="button" disabled>Next level</button><p class="sub">Out of order. Engineer required.</p>'));
          c.on(el, 'click', (e) => { if (e.target.closest('button') && !e.target.closest('button').disabled) g.solve(); });
        },
      },
      {
        id: 'purse', reply: 'We’ll say you earned those.',
        hints: ['The number is written down somewhere in your browser.', 'In developer tools open Application (or Storage), then Local Storage, and set outside.keys to 3.'],
        mount(el, c, g) {
          const K = 'outside.keys';
          g.set(K, '0');
          c.cleanup(() => g.set(K, null));
          el.append($('<p class="clue">This door takes 3 keys. You have <span>0</span>.</p><p class="sub">Your browser is storing them for you.</p>'));
          const span = el.querySelector('span');
          c.every(250, () => {
            const n = parseInt(g.get(K), 10) || 0;
            span.textContent = n;
            if (n >= 3) g.solve();
          });
        },
      },
      {
        id: 'lock', reply: 'Click.',
        hints: ['The console will show you how a function works if you type its name without brackets.', 'In the console run lock(42).'],
        mount(el, c, g) {
          el.append($('<p class="clue">The lock is in the console. So are its instructions.</p>'));
          console.log('%clock(number) opens it. Type lock on its own to see how it works.', 'font: 700 18px Georgia, serif; padding: 6px 0;');
          const open = g.solve;
          window.lock = function lock(number) {
            if (number * 2 + 16 === 100) { open(); return 'Click.'; }
            return 'It doesn’t budge.';
          };
          c.cleanup(() => { delete window.lock; });
        },
      },
    ],
  },
  /* ------------------------------------------------ 8 */
  {
    name: 'Everything', hue: 55, letter: '', act: 1,
    levels: [
      {
        id: 'beside', reply: 'Inseparable.',
        hints: ['One window isn’t enough.', 'Open the game in a second window, and put the two windows next to each other, edges touching.'],
        mount(el, c, g) {
          el.append($('<div class="pair"><i></i><b></b></div><p class="clue">They want to sit side by side.</p>'));
          const pair = el.querySelector('.pair');
          const me = () => ({ x: screenX, y: screenY, w: outerWidth, h: outerHeight });
          let other = null, heard = 0;
          const say = channel(c, (m) => {
            if (m.id === g.tab || m.t !== 'rect') return;
            other = m.r; heard = Date.now();
          });
          c.every(100, () => {
            if (!document.hidden) say({ t: 'rect', id: g.tab, r: me() });
          });
          const near = () => {
            if (document.hidden || !other || Date.now() - heard > 600) { pair.className = 'pair'; return false; }
            const a = me(), b = other;
            const right = b.x + b.w / 2 > a.x + a.w / 2;
            pair.className = 'pair ' + (right ? 'right' : 'left');
            const gap = right ? b.x - (a.x + a.w) : a.x - (b.x + b.w);
            const overlap = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
            return Math.abs(gap) <= 40 && overlap >= Math.min(a.h, b.h) * 0.5;
          };
          hold(c, g, near, 500);
        },
      },
      {
        id: 'throw', reply: 'What a catch.',
        hints: ['Their basket is in the other window.', 'With two windows open, drag the ball out of one and drop it in the other.'],
        mount(el, c, g) {
          el.append($('<div class="court"><i class="ball" draggable="true"></i><b class="basket"></b></div><p class="clue">My ball goes in their basket.</p><p class="sub">&nbsp;</p>'));
          const sub = el.querySelector('.sub');
          c.on(el.querySelector('.ball'), 'dragstart', (e) => e.dataTransfer.setData('text/plain', 'ball:' + g.tab));
          c.on(window, 'drop', (e) => {
            const [kind, from] = (e.dataTransfer?.getData('text/plain') || '').split(':');
            if (kind !== 'ball') return;
            if (from !== g.tab) g.solve();
            else sub.textContent = 'That’s my basket. I said theirs.';
          });
        },
      },
      {
        id: 'bolts', reply: 'Clunk. Clunk. Clunk. Clunk.',
        hints: ['You’ve met all four before. They have to be true at the same time.', 'Make the window narrow and square, keep a second tab of the game open, then take the mouse off the page.'],
        mount(el, c, g) {
          el.append($(`<div class="bolts">
            <span><i class="b-narrow"></i></span><span><i class="b-round"></i></span>
            <span><i class="b-two"></i></span><span><i class="b-hand"></i></span>
          </div><p class="clue">All at once.</p>`));
          const lamps = [...el.querySelectorAll('span')];
          let away = false, heard = 0;
          c.on(document.documentElement, 'mouseleave', () => { away = true; });
          c.on(document.documentElement, 'mouseenter', () => { away = false; });
          c.on(document.documentElement, 'mousemove', () => { away = false; });
          const say = channel(c, (m) => {
            if (m.id === g.tab) return;
            if (m.t === 'ask') say({ t: 'here', id: g.tab });
            if (m.t === 'here') heard = Date.now();
          });
          c.every(500, () => { if (!document.hidden) say({ t: 'ask', id: g.tab }); });
          hold(c, g, () => {
            const on = [innerWidth <= 640, squareness() <= 0.04, Date.now() - heard < 1600, away];
            lamps.forEach((l, i) => l.classList.toggle('on', on[i]));
            return on.every(Boolean);
          }, 900);
        },
      },
      {
        id: 'word', reply: 'Exactly.',
        hints: ['Rearrange the letters you collected.', 'Type: outside'],
        mount(el, c, g) {
          el.append($(`<div class="tiles">${g.letters()}</div><p class="clue">Where have you been this whole time?</p>`));
          g.want('outside');
        },
      },
    ],
  },
  ...more,
];

function chew(el, c, onDrop) {
  const mouth = el.querySelector('.mouth');
  let depth = 0;
  c.on(window, 'dragenter', () => { depth++; mouth.classList.add('open'); });
  c.on(window, 'dragleave', () => { if (--depth <= 0) { depth = 0; mouth.classList.remove('open'); } });
  c.on(window, 'drop', (e) => { depth = 0; mouth.classList.remove('open'); onDrop(e); });
}
