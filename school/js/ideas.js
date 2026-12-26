// The ideas characters explain on the tablet. An idea is a few short pages,
// and most pages have something to poke at. Adding one: give it an entry in
// IDEAS; a page is { text, demo?(el) } and the demo draws itself into el.
import { esc, shape } from '../forge/ui/icons.js';

const INT = `<span class="t-Int ty">${shape('Int')}Int</span>`, BOOL = `<span class="t-Bool ty">${shape('Bool')}Bool</span>`;
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
const lamp = (v) => `<span class="lamp ${v ? 'on' : ''}">${shape('Bool')}${v}</span>`;

/**
 * A tiny live demo. `view(s)` returns HTML; a button with data-do="name" runs
 * acts.name(s, its data-v) and draws again.
 */
function live(s, view, acts = {}) {
  return (el) => {
    const draw = () => { el.innerHTML = view(s); };
    el.onclick = (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      const v = b.dataset.v, d = b.dataset.do;
      if (d === 'step') { const [k, by, lo, hi] = v.split(','); s[k] = Math.max(+lo, Math.min(+hi, s[k] + +by)); } else acts[d](s, v);
      draw();
      const again = [...el.querySelectorAll('[data-do]')].find((x) => x.dataset.do === d && x.dataset.v === v);
      if (again) again.focus();
    };
    draw();
  };
}
const stepper = (s, k, lo, hi, by = 1, label = k) => `<span class="stepper"><b>${esc(label)}</b><button type="button" data-do="step" data-v="${k},${-by},${lo},${hi}" aria-label="${esc(label)} down">−</button>` +
  `<output>${s[k]}</output><button type="button" data-do="step" data-v="${k},${by},${lo},${hi}" aria-label="${esc(label)} up">+</button></span>`;
const btn = (d, v, t, on) => `<button type="button" class="dbtn${on ? ' on' : ''}" data-do="${d}" data-v="${esc(v)}">${t}</button>`;

export const IDEAS = [
  {
    id: 'functions', title: 'What’s a function?', who: 'Uncle Erdős', icon: 'fn',
    pages: [
      { text: 'A function is a little machine. Something goes in, and one answer comes out. This one is called double. Change what goes in.',
        demo: live({ n: 4 }, (s) => `<div class="fnbox">${stepper(s, 'n', 0, 50, 1, 'in')}<span class="arrow">→</span><span class="mach">double</span><span class="arrow">→</span><output class="big">${s.n * 2}</output></div>`) },
      { text: 'Some functions need more than one thing, so each one gets a name. This one is called tiles. The names let you write the rule before you know the numbers.',
        demo: live({ wide: 5, tall: 3 }, (s) => `<div class="fnbox">${stepper(s, 'wide', 1, 9)}${stepper(s, 'tall', 1, 5)}<span class="arrow">→</span><output class="big">${s.wide * s.tall}</output></div>` +
          `<div class="tiles" style="grid-template-columns:repeat(${s.wide},22px)">${'<i></i>'.repeat(s.wide * s.tall)}</div><p class="rule">rule: wide × tall</p>`) },
      { text: 'You build a rule one step at a time, like pressing calculator keys. Start with something, then keep doing things to it. The number on the right is what you’ve got so far.',
        demo: live({ n: 10, at: 1 }, (s) => {
          const rows = [['n', s.n], ['+ 5', s.n + 5], ['× 2', (s.n + 5) * 2]].slice(0, s.at);
          return `<div class="tape">${rows.map(([a, b]) => `<div><b>${a}</b><output>${b}</output></div>`).join('')}</div><div class="row">${stepper(s, 'n', 0, 50)}` +
            (s.at < 3 ? btn('more', '', 'Do the next step') : btn('again', '', 'Start over')) + '</div>';
        }, { more: (s) => { s.at++; }, again: (s) => { s.at = 1; } }) },
    ],
  },
  {
    id: 'types', title: 'What kind of thing is it?', who: 'Uncle Erdős', icon: 'ty',
    pages: [
      { text: `Everything in Math Forge is some kind of thing. The kind is called its type. ${INT} is a whole number. ${BOOL} is true or false. Which is this?`,
        demo: live({ v: 42, n: 0, msg: '' }, (s) => `<output class="big">${s.v}</output><div class="row">${btn('is', 'Int', INT)}${btn('is', 'Bool', BOOL)}</div><p class="say" role="status">${s.msg || '&nbsp;'}</p>`,
          { is: (s, t) => {
            const right = (typeof s.v === 'boolean') === (t === 'Bool');
            if (!right) { s.msg = `Not that one. ${s.v} ${typeof s.v === 'boolean' ? 'is an answer to a yes-or-no question.' : 'is a number.'}`; return; }
            s.n++; const was = s.v;
            do s.v = pick([7, -3, 0, 100, true, false, 65]); while (s.v === was);
            s.msg = `Yes! ${was} is ${t === 'Int' ? 'an Int' : 'a Bool'}. That’s ${s.n} right.`;
          } }) },
      { text: 'Types tell you what fits. A step like “take away 35” needs a number to work on. Try dropping something in the slot.',
        demo: live({ v: null }, (s) => `<div class="slot t-Int ${typeof s.v === 'boolean' ? 'no' : ''}"><span>${s.v === null ? shape('Int') + 'Int' : s.v}</span> − 35</div>` +
          `<div class="row">${[100, true, 40, false].map((v) => btn('put', String(v), String(v), s.v === v)).join('')}</div>` +
          `<p class="say" role="status">${s.v === null ? '&nbsp;' : typeof s.v === 'boolean' ? `${s.v} − 35? That doesn’t mean anything. It doesn’t fit.` : `It fits. ${s.v} − 35 is ${s.v - 35}.`}</p>`,
        { put: (s, v) => { s.v = v === 'true' ? true : v === 'false' ? false : +v; } }) },
      { text: 'Now you can read the top line of any program. Tap each part.',
        demo: live({ k: 'name' }, (s) => {
          const parts = { let: ['let', '“Here comes something with a name.”'], name: ['roundToTen', 'The function’s name.'], input: [`(n: ${INT})`, 'What goes in: something called n, and it’s an Int, a whole number.'],
            out: [`: ${INT}`, 'What comes out: also an Int.'], eq: ['=', '“…and here’s the rule.” The steps go underneath.'] };
          return `<div class="sig">${Object.entries(parts).map(([k, [t]]) => btn('see', k, t, s.k === k)).join('')}</div><p class="say" role="status">${parts[s.k][1]}</p>`;
        }, { see: (s, k) => { s.k = k; } }) },
    ],
  },
  {
    id: 'mod', title: 'What’s left over?', who: 'Ms. Ortiz', cls: 'math', icon: 'mod',
    pages: [
      { text: 'mod shares things into equal groups and tells you how many are left over. Change the numbers and watch the last row.',
        demo: live({ n: 17, size: 5 }, (s) => {
          const left = s.n % s.size;
          return `<div class="row">${stepper(s, 'n', 0, 40)}${stepper(s, 'size', 2, 9, 1, 'groups of')}</div>` +
            `<div class="dots" style="grid-template-columns:repeat(${s.size},16px)">${Array.from({ length: s.n }, (_, i) => `<i class="${i >= s.n - left ? 'left' : ''}"></i>`).join('')}</div><p class="rule">${s.n} mod ${s.size} is ${left}</p>`;
        }) },
      { text: 'That makes mod good at going around in circles. Keep walking and see what happens to n mod 6.',
        demo: live({ n: 0 }, (s) => `<div class="ring">${Array.from({ length: 6 }, (_, i) => {
          const a = i / 6 * 6.283 - 1.571;
          return `<b class="${i === s.n % 6 ? 'on' : ''}" style="left:${50 + 40 * Math.cos(a)}%;top:${50 + 40 * Math.sin(a)}%">${i}</b>`;
        }).join('')}<output>n = ${s.n}</output></div><p class="rule">${s.n} mod 6 is ${s.n % 6}</p><div class="row">${btn('go', '', 'Take a step')}</div>`, { go: (s) => { s.n++; } }) },
    ],
  },
  {
    id: 'choose', title: 'If, then, else', who: 'Mr. Bell', cls: 'english', icon: 'if',
    pages: [
      { text: `choose looks at a ${BOOL} and picks a side. True takes “then”. False takes “else”. The other side is ignored.`,
        demo: live({ r: true }, (s) => `<div class="row">It’s raining: ${btn('flip', '', lamp(s.r))}</div><div class="fork"><p class="${s.r ? 'on' : ''}">then <b>take a coat</b></p><p class="${s.r ? '' : 'on'}">else <b>take a hat</b></p></div>`, { flip: (s) => { s.r = !s.r; } }) },
      { text: 'Usually a question comes first. Movie tickets cost less for kids. Find the age where the price changes.',
        demo: live({ age: 9 }, (s) => {
          const kid = s.age < 13;
          return `<div class="row">${stepper(s, 'age', 5, 20)}</div><div class="tape"><div><b>age</b><output>${s.age}</output></div><div><b>&lt; 13</b><output>${kid}</output></div></div>` +
            `<div class="fork"><p class="${kid ? 'on' : ''}">then <b>8 dollars</b></p><p class="${kid ? '' : 'on'}">else <b>12 dollars</b></p></div>`;
        }) },
    ],
  },
  {
    id: 'compare', title: 'Asking questions about numbers', who: 'Dr. Kwan', cls: 'science', icon: 'cmp',
    pages: [
      { text: `A comparison takes two numbers and answers true or false. So two ${INT}s go in, and a ${BOOL} comes out.`,
        demo: live({ a: 5, b: 8 }, (s) => {
          const { a, b } = s;
          return `<div class="row">${stepper(s, 'a', 0, 12)}${stepper(s, 'b', 0, 12)}</div><div class="table">${[['a < b', 'less than', a < b], ['a > b', 'more than', a > b], ['a = b', 'same as', a === b], ['a ≠ b', 'not same', a !== b], ['a ≤ b', 'less or the same', a <= b], ['a ≥ b', 'more or the same', a >= b]]
            .map(([x, w, v]) => `<b>${esc(x)}</b><span>${w}</span>${lamp(v)}`).join('')}</div>`;
        }) },
      { text: 'The only tricky spot is the edge, when both numbers are the same. This ride needs you to be at least 120 cm. Which sign lets in someone exactly 120?',
        demo: live({ h: 120, op: null }, (s) => `<div class="row">${stepper(s, 'h', 110, 130, 1, 'height')}</div><div class="row">${btn('op', '>', 'height &gt; 120', s.op === '>')}${btn('op', '≥', 'height ≥ 120', s.op === '≥')}</div>` +
          `<p class="say" role="status">${s.op ? ((s.op === '>' ? s.h > 120 : s.h >= 120) ? 'True. Climb on!' : s.h === 120 ? 'False. Exactly 120, and turned away!' : 'False. Not tall enough.') : '&nbsp;'}</p>`, { op: (s, v) => { s.op = v; } }) },
    ],
  },
  {
    id: 'logic', title: 'And, or, not', who: 'Mr. Abbott', cls: 'history', icon: 'or',
    pages: [
      { text: 'Rules often join two yes-or-no facts. “or” needs just one of them to be true. “and” needs both. Flip the switches.',
        demo: live({ a: true, b: false }, (s) => `<div class="row">owns land ${btn('f', 'a', lamp(s.a))} paid tax ${btn('f', 'b', lamp(s.b))}</div><div class="table three"><b>land or tax</b><span></span>${lamp(s.a || s.b)}<b>land and tax</b><span></span>${lamp(s.a && s.b)}<b>land not</b><span></span>${lamp(!s.a)}</div>`, { f: (s, k) => { s[k] = !s[k]; } }) },
      { text: 'You can keep adding to an “or”. Each one is another way for the answer to be true. When is this shop closed?',
        demo: live({ sun: false, late: false, snow: false }, (s) => `<div class="row">${[['sun', 'Sunday'], ['late', 'after 6'], ['snow', 'snow day']].map(([k, t]) => btn('f', k, t, s[k])).join('')}</div><p class="rule">Sunday or after 6 or snow day</p><div class="row">closed: ${lamp(s.sun || s.late || s.snow)}</div>`, { f: (s, k) => { s[k] = !s[k]; } }) },
    ],
  },
  {
    id: 'state', title: 'A screen is just numbers', who: 'Dex', icon: 'st',
    pages: [
      { text: 'Everything you see in an old game is a grid of numbers. 0 is empty. 1 is red. 2 is blue. Tap squares to change them, then show the numbers.',
        demo: live({ g: [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0], raw: false }, (s) => `<div class="cells">${s.g.map((v, i) => `<button type="button" data-do="hit" data-v="${i}" class="c${s.raw ? 'n' : v}" aria-label="square ${i % 5}, ${Math.floor(i / 5)} is ${v}">${s.raw ? v : ''}</button>`).join('')}</div><div class="row">${btn('raw', '', s.raw ? 'Show the colours' : 'Show the numbers')}</div>`,
          { hit: (s, i) => { s.g[i] = (s.g[i] + 1) % 3; }, raw: (s) => { s.raw = !s.raw; } }) },
      { text: 'Each square has an address: x across, then y down, both counting from 0. This screen’s size is 4. Tap inside it, then tap just off the edge.',
        demo: live({ x: 1, y: 2 }, (s) => {
          const off = s.x < 0 || s.y < 0 || s.x > 3 || s.y > 3;
          return `<div class="cells six">${Array.from({ length: 36 }, (_, i) => { const x = i % 6 - 1, y = Math.floor(i / 6) - 1, out = x < 0 || y < 0 || x > 3 || y > 3; return `<button type="button" data-do="at" data-v="${x},${y}" class="${out ? 'out' : 'c0'}${x === s.x && y === s.y ? ' me' : ''}" aria-label="x ${x}, y ${y}"></button>`; }).join('')}</div>` +
            `<p class="rule">x = ${s.x}, y = ${s.y}</p><p class="say" role="status">${off ? 'Off the screen! ' + (s.x < 0 || s.y < 0 ? 'That’s less than 0.' : 'The last square is 3, because we started at 0.') : 'On the screen.'}</p>`;
        }, { at: (s, v) => { [s.x, s.y] = v.split(',').map(Number); } }) },
    ],
  },
];
export const ideaById = (id) => IDEAS.find((i) => i.id === id);
/** The idea a class teaches. */
export const ideaOfClass = (cls) => IDEAS.find((i) => i.cls === cls);
