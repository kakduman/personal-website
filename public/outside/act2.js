// The second half: levels 41 on. Same shape as levels.js.

const $ = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content;
};

function hold(c, g, test, ms) {
  let since = 0;
  c.every(100, () => {
    if (!test()) { since = 0; return; }
    since ||= Date.now();
    if (Date.now() - since >= ms) g.solve();
  });
}

function channel(c, onMessage) {
  const bc = new BroadcastChannel('outside');
  bc.onmessage = (e) => onMessage(e.data);
  c.cleanup(() => bc.close());
  return (msg) => bc.postMessage(msg);
}

function after(c, ms, fn) {
  const id = setTimeout(fn, ms);
  c.cleanup(() => clearTimeout(id));
}

// Copying anything on the page puts `text` on the clipboard instead.
function copies(c, text) {
  c.on(document, 'copy', (e) => { e.preventDefault(); e.clipboardData.setData('text/plain', text); });
  c.cleanup(() => getSelection().removeAllRanges());
}

// A link that downloads a small text file made on the spot.
function download(c, link, name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  link.href = url;
  link.download = name;
  c.cleanup(() => URL.revokeObjectURL(url));
}

// Any typed face, or any emoji. Each line is one family.
const FACE = new RegExp([
  /[:;=]['’,]?[-^o]?[()[\]{}|/\\<>*$@#]/,             // :) >:( :'( :-/ ;] :| :*
  /[:;=]['’,]?-?[DPpOoXxSsCc03](?![a-z0-9])/,         // :D :P :O :3 :c
  /[()[\]{}|/\\]-?['’,]?[:;=]/,                       // (: ):
  /(?<![a-z0-9])(?:D-?['’]?[:;=]|[xX]-?[D()]|[8B]-?\))(?![a-z0-9])/, // D: xD B)
  /<\/?3/,                                            // <3 </3
  /(?<![a-z0-9])[\^\-~=.•°ಠTtOoUuQq;><*@]_+[\^\-~=.•°ಠTtOoUuQq;><*@](?![a-z0-9])/, // ^_^ T_T o_O ._.
  /[\^\-><]\.[\^\-><]|>-?</,                          // >.< -.- ><
  /\^\^|ツ/,
  /\p{Extended_Pictographic}/u,
].map((r) => r.source).join('|'), 'u');

export const more = [
  /* ------------------------------------------------ 9 */
  {
    name: 'The hand', hue: 340, letter: 'L', act: 2, note: 'You didn’t think that was all of it?',
    levels: [
      {
        id: 'hold', reply: 'Thanks. My arms were full.',
        hints: ['A click is too short.', 'Press the mouse button down on it and keep it down for four seconds.'],
        mount(el, c, g) {
          el.append($('<button class="big holdme" type="button">Hold this</button><div class="ring"></div>'));
          const b = el.querySelector('button'), ring = el.querySelector('.ring');
          let down = 0;
          c.on(b, 'pointerdown', (e) => { if (e.button === 0) down = Date.now(); });
          for (const t of ['pointerup', 'pointercancel', 'blur']) c.on(window, t, () => { down = 0; });
          c.on(b, 'pointerleave', () => { down = 0; });
          c.every(50, () => {
            const p = down ? Math.min(1, (Date.now() - down) / 4000) : 0;
            ring.style.setProperty('--p', p.toFixed(3));
            if (p >= 1) g.solve();
          });
        },
      },
      {
        id: 'whisper', reply: 'Velvet. Keep it to yourself.',
        hints: ['It speaks if you stay close and keep still.', 'Rest the mouse on the face without moving until a little label appears. Type the word.'],
        mount(el, c, g) {
          el.append($('<div class="face" title="psst. the word is velvet"><i></i><i></i><b></b></div><p class="clue">I’m shy. Come close and keep still.</p>'));
          g.want('velvet');
        },
      },
      {
        id: 'where', reply: 'You looked before you leapt.',
        hints: ['Your browser shows where a link goes before you click it.', 'Rest the mouse on the link and read the bottom corner of the window. Type the word.'],
        mount(el, c, g) {
          el.append($('<p class="clue">Don’t follow <a href="#the-word-is-lantern">this link</a>.<br>Just find out where it goes.</p>'));
          c.on(el.querySelector('a'), 'click', (e) => { e.preventDefault(); g.toast('Don’t follow it, I said.'); });
          g.want('lantern');
        },
      },
      {
        id: 'roomy', reply: 'Ahh. Room to stretch.',
        hints: ['Look closely at the bottom right corner of the box.', 'Drag the box’s bottom right corner to make it much bigger.'],
        mount(el, c, g) {
          el.append($('<div class="plot"><textarea class="roomy" readonly spellcheck="false" aria-label="A cramped box">It’s cramped in here.</textarea></div><p class="clue">I need more room.</p>'));
          const box = el.querySelector('textarea');
          c.every(100, () => {
            const big = Math.min(1, box.offsetWidth / 380) + Math.min(1, box.offsetHeight / 220);
            box.value = big < 1.1 ? 'It’s cramped in here.' : big < 1.7 ? 'Oh, that’s nicer. Keep going.' : 'Nearly…';
          });
          hold(c, g, () => box.offsetWidth >= 380 && box.offsetHeight >= 220, 300);
        },
      },
      {
        id: 'dig', reply: 'Treasure!',
        hints: ['Down. A long way down.', 'Scroll to the very bottom. The End key, or Cmd with the down arrow, is quicker.'],
        mount(el, c, g) {
          const FINDS = ['grass', 'a worm', 'roots', 'a lost marble', 'clay', 'half a coffee mug', 'more clay', 'an arrowhead',
            'gravel', 'somebody’s keys', 'rock', 'rock', 'a very old shoe', 'rock', 'part of a dinosaur', 'rock', 'warm rock', 'nearly'];
          el.append($(`<div class="pit" tabindex="0"><p class="clue">Dig.</p>
            ${FINDS.map((f, i) => `<p style="left:${12 + (i * 37) % 62}%;top:${900 + i * 1600}px">${f}</p>`).join('')}
            <div class="chest"></div></div><p class="ui depth">0 ft</p>`));
          const pit = el.querySelector('.pit'), depth = el.querySelector('.depth');
          pit.focus({ preventScroll: true });
          const look = () => {
            const end = pit.scrollHeight - pit.clientHeight;
            depth.textContent = Math.round(pit.scrollTop / 10).toLocaleString('en-US') + ' ft';
            if (end > 0 && pit.scrollTop >= end - 4) after(c, 700, g.solve);
          };
          c.on(pit, 'scroll', look);
        },
      },
      {
        id: 'both', reply: 'In two places at once.',
        hints: ['You want it open, and you want to stay.', 'Open the link in a new tab: Cmd-click it (Ctrl-click on Windows), or right-click it.'],
        mount(el, c, g, boot) {
          const say = channel(c, (m) => { if (m.t === 'linked' && m.id !== g.tab) g.solve(); });
          if (boot && g.query.get('from') === 'link') {
            el.append($('<p class="clue">Yes, this is it.</p><p class="sub">Your other tab is pleased.</p>'));
            say({ t: 'linked', id: g.tab });
            return;
          }
          el.append($(`<p class="clue">Go through <a href="${g.base}?from=link#${g.n}">here</a>, but stay here.</p><p class="sub">&nbsp;</p>`));
          c.on(el.querySelector('a'), 'click', (e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            el.querySelector('.sub').textContent = 'That would mean leaving.';
          });
        },
      },
    ],
  },
  /* ------------------------------------------------ 10 */
  {
    name: 'The form', hue: 110, letter: 'O', act: 2,
    levels: [
      {
        id: 'leap', reply: 'See you in four years.',
        hints: ['Most Februaries stop one short of it.', 'Choose February 29 in a leap year, such as 2024 or 2028.'],
        mount(el, c, g) {
          el.append($('<p class="clue">Pick a day most years don’t have.</p><input class="field" type="date" aria-label="Date">'));
          const f = el.querySelector('input');
          c.on(f, 'input', () => { if (/^[1-9]\d{3}-02-29$/.test(f.value)) g.solve(); });
        },
      },
      {
        id: 'nudge', reply: 'To the millimeter.',
        hints: ['The mouse is too clumsy for this. What else moves a slider?', 'Drag it close, then use the left and right arrow keys.'],
        mount(el, c, g) {
          el.append($('<p class="clue"><span class="num">1,234</span></p><input class="slide" type="range" min="0" max="10000" value="1234" aria-label="Amount"><p class="sub">Exactly 5,000, please.</p>'));
          const f = el.querySelector('input'), num = el.querySelector('.num');
          c.on(f, 'input', () => { num.textContent = (+f.value).toLocaleString('en-US'); });
          hold(c, g, () => +f.value === 5000, 600);
        },
      },
      {
        id: 'paint', reply: 'Can’t see the join.',
        hints: ['Click the right half to choose a color.', 'The color picker has an eyedropper. Use it on the left half, or get close by eye.'],
        mount(el, c, g) {
          const T = [214, 92, 58];
          el.append($(`<div class="disc"><i style="background:rgb(${T})"></i><input type="color" value="#8899aa" aria-label="Color of the right half"></div><p class="clue">Make me one color.</p><p class="sub">&nbsp;</p>`));
          const f = el.querySelector('input'), sub = el.querySelector('.sub');
          const off = () => Math.hypot(...T.map((v, i) => v - parseInt(f.value.slice(1 + i * 2, 3 + i * 2), 16)));
          c.on(f, 'input', () => { const d = off(); sub.textContent = d < 32 ? 'Yes.' : d < 80 ? 'Very close.' : d < 130 ? 'Warmer.' : 'Not that.'; });
          hold(c, g, () => off() < 32, 700);
        },
      },
      {
        id: 'spell', reply: 'Much better. Thank you.',
        hints: ['One of the words is spelled wrong.', 'Click into the letter and change “seperate” to “separate”. Right-clicking the word may offer to do it for you.'],
        mount(el, c, g) {
          el.append($('<textarea class="field letter" spellcheck="true" lang="en" aria-label="Letter"></textarea><p class="clue">My teacher sent this back.</p>'));
          const f = el.querySelector('textarea');
          f.value = 'Dear Grandma, we had a great vacation. Dad and I had seperate rooms because of the snoring.';
          c.on(f, 'input', () => { if (/\bseparate\b/i.test(f.value)) after(c, 500, g.solve); });
        },
      },
      {
        id: 'smile', reply: 'I know the feeling.',
        hints: ['Letters won’t do. Make a face.', 'Click the box and type :) or :( or any emoji.'],
        mount(el, c, g) {
          el.append($('<p class="clue">How are you feeling?</p><input class="field" type="text" autocomplete="off" aria-label="Your answer"><p class="sub">Don’t tell me in words.</p>'));
          const f = el.querySelector('input');
          c.on(f, 'input', () => { if (FACE.test(f.value)) after(c, 400, g.solve); });
        },
      },
    ],
  },
  /* ------------------------------------------------ 11 */
  {
    name: 'More tabs', hue: 265, letter: 'D', act: 2,
    levels: [
      {
        id: 'icon', reply: 'Quack.',
        hints: ['Tabs have a title. What else do they have?', 'Watch the tiny icon on this tab. It spells a word, one letter at a time. Type it.'],
        mount(el, c, g) {
          el.append($('<p class="clue">The answer is up there, and it is tiny.</p>'));
          const link = document.createElement('link');
          link.rel = 'icon';
          document.head.append(link);
          c.cleanup(() => { link.href = 'data:,'; link.remove(); });
          const cv = document.createElement('canvas');
          cv.width = cv.height = 64;
          const x = cv.getContext('2d');
          const seq = ['D', 'U', 'C', 'K', '', ''];
          let i = 0;
          const draw = () => {
            const ch = seq[i++ % seq.length];
            x.fillStyle = ch ? '#4b2bb8' : '#cfc8ea';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#fff';
            x.font = '700 56px Georgia, serif';
            x.textAlign = 'center'; x.textBaseline = 'middle';
            x.fillText(ch, 32, 35);
            link.href = cv.toDataURL('image/png');
          };
          draw();
          c.every(1000, draw);
          g.want('duck');
        },
      },
      {
        id: 'half', reply: 'Two halves of a carpet.',
        hints: ['Another copy of this page might know the rest.', 'Open the game in a second tab. Each tab shows half of the word. Type the whole word.'],
        mount(el, c, g) {
          el.append($('<p class="clue halves"><span></span></p><p class="clue">I only know half the word.</p>'));
          const span = el.querySelector('span');
          let mine = 0;
          const draw = () => { span.textContent = mine ? '…PET' : 'CAR…'; };
          draw();
          const say = channel(c, (m) => {
            if (m.id === g.tab) return;
            if (m.t === 'half?') say({ t: 'half', id: g.tab, mine });
            if (m.t === 'half') { mine = 1 - m.mine; draw(); }
          });
          say({ t: 'half?', id: g.tab });
          g.want('carpet');
        },
      },
      {
        id: 'pot', reply: 'Perfect. Pasta?',
        hints: ['It only heats up while you’re in another tab.', 'Switch to another tab, watch this one’s title, and come back as soon as it says Boiling.'],
        mount(el, c, g) {
          el.append($('<div class="pot"><i></i><b></b></div><p class="clue">A watched pot never boils.</p><p class="sub">20°. Don’t let it boil over.</p>'));
          const sub = el.querySelector('.sub');
          let base = 20, left = 0;
          const heat = () => base + (left ? (Date.now() - left) / 125 : 0);
          const show = () => {
            if (!left) return;
            const t = heat();
            document.title = t < 100 ? `${Math.floor(t)}°` : t < 180 ? 'Boiling!' : 'Boiled over';
          };
          c.every(250, show);
          c.on(document, 'visibilitychange', () => {
            if (document.hidden) { left = Date.now(); show(); return; }
            const t = heat();
            left = 0;
            document.title = 'Outside';
            if (t >= 180) { base = 20; sub.textContent = 'It boiled over. Fresh water, 20°.'; }
            else if (t >= 100) g.solve();
            else { base = t; sub.textContent = `Only ${Math.floor(t)}°.`; }
          });
        },
      },
      {
        id: 'keep', reply: 'A keeper. You can delete the bookmark now.',
        hints: ['It does nothing here. It belongs with your bookmarks.', 'Drag “Keep me” onto your bookmarks bar (Cmd or Ctrl with Shift and B shows the bar), then click it there.'],
        mount(el, c, g) {
          el.append($('<p><a class="big keepme" href="javascript:void(window.keep&amp;&amp;window.keep())">Keep me</a></p><p class="clue">I only work from your bookmarks.</p>'));
          c.on(el.querySelector('a'), 'click', (e) => { e.preventDefault(); g.toast('Not from here.'); });
          window.keep = () => g.solve();
          c.cleanup(() => { delete window.keep; });
        },
      },
    ],
  },
  /* ------------------------------------------------ 12 */
  {
    name: 'The computer', hue: 45, letter: 'W', act: 2,
    levels: [
      {
        id: 'minute', reply: 'On the dot.',
        hints: ['You’ll need a clock. There’s one on your screen already.', 'Watch your computer’s clock and press the button the moment the minute changes.'],
        mount(el, c, g) {
          el.append($('<button class="big" type="button">Now</button><p class="clue">Press it just as the minute changes.</p><p class="sub">&nbsp;</p>'));
          c.on(el.querySelector('button'), 'click', () => {
            const s = (Date.now() / 1000) % 60;
            if (s <= 2.5 || s >= 58.5) return g.solve();
            el.querySelector('.sub').textContent = s > 30 ? 'Too early.' : 'Too late.';
          });
        },
      },
      {
        id: 'theater', reply: 'Bravo.',
        hints: ['Bigger than maximized. The rest of your computer has to disappear.', 'Make the browser full screen: the green button or Ctrl+Cmd+F on a Mac, F11 on Windows.'],
        mount(el, c, g) {
          el.append($('<div class="curtain"><i></i><b></b></div><p class="clue">The show starts when I have the whole screen.</p>'));
          const full = () => !!document.fullscreenElement
            || matchMedia('(display-mode: fullscreen)').matches
            || (outerHeight >= screen.height && outerWidth >= screen.width);
          c.every(100, () => el.querySelector('.curtain').classList.toggle('open', full()));
          hold(c, g, full, 1200);
        },
      },
      {
        id: 'copycat', reply: 'Never trust a clipboard.',
        hints: ['Copy it, then see what you really got.', 'Select the sentence, copy it, and paste it somewhere, such as the address bar. Type the word.'],
        mount(el, c, g) {
          el.append($('<p class="clue pick">This sentence is different once you’ve copied it.</p>'));
          copies(c, 'Told you. The word is walrus.');
          g.want('walrus');
        },
      },
      {
        id: 'picture', reply: 'Gerald says hello.',
        hints: ['You’re only seeing one corner of the picture.', 'Right-click the picture and open it in a new tab. Then type the name.'],
        mount(el, c, g) {
          el.append($('<img class="photo" src="picture.svg" alt="Somebody’s legs"><p class="clue">What’s my name?</p><p class="sub">It’s in the picture. This is only the corner.</p>'));
          g.want('gerald');
        },
      },
      {
        id: 'package', reply: 'Phew. That one ticks.',
        hints: ['Take it, then bring it back.', 'Click the package to download it, then drag the downloaded file onto the page.'],
        mount(el, c, g) {
          el.append($('<a class="parcel" aria-label="Download the package"></a><p class="clue">Return to sender.</p><p class="sub">&nbsp;</p>'));
          const a = el.querySelector('a'), sub = el.querySelector('.sub');
          download(c, a, 'package.txt', 'Please return this package to the page it came from.\n');
          c.on(a, 'dragstart', (e) => e.preventDefault());
          c.on(a, 'click', () => { sub.textContent = 'It’s in your downloads. I am the sender.'; });
          c.on(window, 'drop', (e) => {
            const f = e.dataTransfer?.files?.[0];
            if (!f) return;
            if (/^package/i.test(f.name)) g.solve();
            else sub.textContent = `“${f.name}” isn’t mine.`;
          });
        },
      },
      {
        id: 'contract', reply: 'A pleasure doing business.',
        hints: ['It’s only a text file. You can write in it.', 'Download it, open it, type anything after “Signed:”, save it, and drop it on the page.'],
        mount(el, c, g) {
          el.append($('<a class="sheet" aria-label="Download the contract"><i></i><i></i><i></i><b>×</b></a><p class="clue">Sign here, please.</p><p class="sub">&nbsp;</p>'));
          const a = el.querySelector('a'), sub = el.querySelector('.sub');
          download(c, a, 'contract.txt', 'CONTRACT\n\nI, the player, agree to keep going.\n\nSigned: \n');
          c.on(a, 'dragstart', (e) => e.preventDefault());
          c.on(a, 'click', () => { sub.textContent = 'Bring it back when you’ve signed it.'; });
          let live = true;
          c.cleanup(() => { live = false; });
          c.on(window, 'drop', async (e) => {
            const f = e.dataTransfer?.files?.[0];
            if (!f) return;
            const text = f.size < 200000 ? await f.text().catch(() => '') : '';
            if (!live) return;
            if (!/agree to keep going/i.test(text)) sub.textContent = 'That isn’t the contract.';
            else if (/signed:[ \t_]*[^\s_]/i.test(text)) g.solve();
            else sub.textContent = 'You haven’t signed it.';
          });
        },
      },
    ],
  },
  /* ------------------------------------------------ 13 */
  {
    name: 'Deeper', hue: 205, letter: 'R', act: 2,
    levels: [
      {
        id: 'dots', reply: 'So much for secrets.',
        hints: ['The word is really there. The box has been told to hide it.', 'Inspect the box, change type="password" to type="text", then type the word.'],
        mount(el, c, g) {
          el.append($('<input class="field" type="password" readonly autocomplete="off" aria-label="Hidden word"><p class="clue">The word is in the box.</p>'));
          el.querySelector('input').value = 'hedgehog';
          g.want('hedgehog');
        },
      },
      {
        id: 'snail', reply: 'A new record.',
        hints: ['He’s been given a whole day to get there. Who decided that?', 'Inspect the snail and change 86400s in its style to 1s.'],
        mount(el, c, g) {
          el.append($(`<div class="track"><span class="snail" style="animation-duration: 86400s"><svg viewBox="0 0 90 60" aria-hidden="true">
            <path class="body" d="M4 56 Q30 40 62 46 Q66 22 74 22 Q86 22 84 40 Q82 56 66 56 Z"/><path class="eye" d="M74 24 L70 8 M79 24 L82 8"/>
            <circle class="shell" cx="36" cy="30" r="22"/><path class="curl" d="M36 30 q6-6 8 2 q0 10-10 9 q-12-3-9-14 q5-12 18-8"/></svg></span><b></b></div>
            <p class="clue">He’ll get there tomorrow.</p>`));
          const flag = el.querySelector('b');
          hold(c, g, () => {
            const s = el.querySelector('.snail');
            return s && s.getBoundingClientRect().right >= flag.getBoundingClientRect().left - 4;
          }, 200);
        },
      },
      {
        id: 'cookie', reply: 'Baked fresh this morning.',
        hints: ['Websites leave these in your browser all the time.', 'In developer tools open Application (or Storage), then Cookies. Or run document.cookie in the console. Type the flavor.'],
        mount(el, c, g) {
          document.cookie = 'flavor=cinnamon; max-age=86400; SameSite=Lax';
          c.cleanup(() => { document.cookie = 'flavor=; max-age=0; SameSite=Lax'; });
          el.append($('<div class="biscuit"><i></i><i></i><i></i><i></i></div><p class="clue">I left you a cookie. What flavor is it?</p>'));
          g.want('cinnamon');
        },
      },
      {
        id: 'mail', reply: 'Finally, somebody opens the mail.',
        hints: ['The page keeps fetching something. Your browser can show you what.', 'In developer tools open Network, wait for mail.txt, and read its response. Type the word.'],
        mount(el, c, g) {
          el.append($('<div class="mailbox"><i></i></div><p class="clue">I get a letter every few seconds. Nobody reads them.</p>'));
          const flag = el.querySelector('.mailbox');
          const go = () => {
            fetch('mail.txt', { cache: 'no-store' }).catch(() => {});
            flag.classList.remove('ding'); void flag.offsetWidth; flag.classList.add('ding');
          };
          go();
          c.every(4000, go);
          g.want('pigeon');
        },
      },
      {
        id: 'phone', reply: 'Hello? Yes, speaking.',
        hints: ['Developer tools can make your browser pretend to be something else.', 'With developer tools open, turn on the device toolbar (the phone and tablet icon) and choose a phone. In Safari or Firefox look for Responsive Design Mode.'],
        mount(el, c, g) {
          el.append($('<div class="handset"><i></i></div><p class="clue">I only talk to phones. Pretend.</p>'));
          hold(c, g, () => matchMedia('(pointer: coarse)').matches || /Mobi|iPhone|Android/i.test(navigator.userAgent), 500);
        },
      },
    ],
  },
  /* ------------------------------------------------ 14 */
  {
    name: 'Further out', hue: 140, letter: '', act: 2,
    levels: [
      {
        id: 'safe', reply: 'And it swings open.',
        hints: ['What turns the dial?', 'The width of the window turns it. Stop on each number for a moment, in order. It can’t be full screen.'],
        mount(el, c, g) {
          const CODE = [10, 38, 22];
          const ticks = Array.from({ length: 50 }, (_, i) =>
            `<path d="M0-92 V${i % 5 ? -84 : -78}" transform="rotate(${i * 7.2})"/>` +
            (i % 10 ? '' : `<text transform="rotate(${i * 7.2}) translate(0 -60)">${i}</text>`)).join('');
          el.append($(`<div class="safe"><svg viewBox="-110 -110 220 220" aria-hidden="true"><circle r="104"/><g>${ticks}</g><path class="mark" d="M-7-108 H7 L0-92 Z"/></svg><p class="read"></p></div>
            <p class="clue code">${CODE.map((n) => `<span>${n}</span>`).join(' ')}</p>`));
          const dial = el.querySelector('g'), read = el.querySelector('.read'), marks = [...el.querySelectorAll('.code span')];
          const span = Math.max(500, (screen.availWidth || 1300) - 660);
          let i = 0, since = 0;
          c.every(80, () => {
            const v = Math.max(0, Math.min(49, Math.round((innerWidth - 580) / span * 49)));
            dial.style.transform = `rotate(${-v * 7.2}deg)`;
            read.textContent = v;
            if (i >= CODE.length) return;
            if (v !== CODE[i]) { since = 0; return; }
            since ||= Date.now();
            if (Date.now() - since < 600) return;
            marks[i++].classList.add('on');
            since = 0;
            if (i === CODE.length) after(c, 600, g.solve);
          });
        },
      },
      {
        id: 'hunt', reply: 'Nothing gets past you.',
        hints: ['A tab, a hover, a sheet of paper and a copy. You’ve found words in all of them.', 'Read the tab’s title. Rest the mouse on the second box. Open the print preview. Copy the clue and paste it somewhere. Type all four words.'],
        mount(el, c, g) {
          const WORDS = ['fern', 'moth', 'salt', 'drum'];
          document.title = 'fern';
          g.paper('salt');
          copies(c, 'drum');
          el.append($(`<div class="slots"><span></span><span title="moth"></span><span></span><span></span></div>
            <p class="clue pick">Four words, in four places you’ve looked before.</p>`));
          const slots = [...el.querySelectorAll('.slots span')];
          let said = '';
          c.on(window, 'keydown', (e) => {
            if (e.metaKey || e.ctrlKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
            said = (said + e.key.toLowerCase()).slice(-4);
            const k = WORDS.indexOf(said);
            if (k < 0) return;
            slots[k].textContent = WORDS[k];
            slots[k].classList.add('on');
            if (slots.every((s) => s.textContent)) after(c, 700, g.solve);
          });
        },
      },
      {
        id: 'eclipse', reply: 'You can look now.',
        hints: ['The sun is in one window. The moon is in another.', 'Open the game in a second window, make both small, then drag one so its middle sits right on top of the other’s.'],
        mount(el, c, g) {
          el.append($('<div class="orb sun"></div><p class="clue">Make an eclipse.</p><p class="sub">&nbsp;</p>'));
          const orb = el.querySelector('.orb'), sub = el.querySelector('.sub');
          const me = () => ({ x: screenX + outerWidth / 2, y: screenY + outerHeight / 2 });
          let other = null, heard = 0, apart = false, moon = false;
          const say = channel(c, (m) => {
            if (m.id === g.tab) return;
            if (m.t === 'sky?') say({ t: 'sky', id: g.tab, at: me(), hidden: document.hidden });
            if (m.t !== 'sky') return;
            other = m; heard = Date.now();
            const now = g.tab > m.id;
            if (now !== moon) { moon = now; orb.className = 'orb ' + (moon ? 'moon' : 'sun'); }
          });
          // Two tabs of one window are always in the same place, so the two
          // must first have been seen side by side.
          hold(c, g, () => {
            if (document.hidden) return false;
            say({ t: 'sky?', id: g.tab });
            if (!other || Date.now() - heard > 1500) { sub.textContent = '\u00a0'; return false; }
            const a = me(), d = Math.hypot(a.x - other.at.x, a.y - other.at.y);
            if (!other.hidden && d > 140) apart = true;
            sub.textContent = apart ? (d > 260 ? 'The other one is out there.' : d > 60 ? 'Getting darker.' : 'Hold it there.') : 'They need a window each.';
            orb.classList.toggle('near', apart && d <= 60);
            return apart && d <= 60;
          }, 700);
        },
      },
      {
        id: 'world', reply: 'It’s right there.',
        hints: ['Rearrange the five letters you collected.', 'Type: world'],
        mount(el, c, g) {
          el.append($(`<div class="tiles">${g.letters()}</div><p class="clue">You’re outside. What’s out there?</p>`));
          g.want('world');
        },
      },
    ],
  },
];
