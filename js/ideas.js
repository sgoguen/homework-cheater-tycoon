// The ideas characters explain on the tablet. An idea is a few short pages,
// and most pages have something to poke at. Adding one: give it an entry in
// IDEAS; a page is { text, demo?(el) } and the demo draws itself into el.
//
// The rule for writing one: the player already wants something this explains.
// Start from that thing, use its numbers, and stop once they can go and do it.
import { esc, shape } from '../forge/ui/icons.js';

const INT = `<span class="t-Int ty">${shape('Int')}Int</span>`, BOOL = `<span class="t-Bool ty">${shape('Bool')}Bool</span>`;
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
    id: 'names', title: 'Numbers you don’t know yet', who: 'Milo',
    pages: [
      { text: 'The machine can’t know what the next person will put in. So its rule uses names. “paid” is whatever goes in the slot, and “price” is whatever the juice costs. Be a few customers.',
        demo: live({ paid: 100, price: 65 }, (s) => `<div class="row">${stepper(s, 'paid', 50, 300, 50)}${stepper(s, 'price', 5, 50, 5)}</div>` +
          `<p class="rule">change for this one: ?</p><p class="say">You could work each one out. The machine needs one rule that works for all of them.</p>`) },
    ],
  },
  {
    id: 'mod', title: 'What’s left over', who: 'Ms. Ortiz', cls: 'math',
    pages: [
      { text: 'Number one: 29 eggs, cartons of 12. Fill cartons until you can’t. The eggs that don’t fill a carton are the answer, and the key that finds them is called mod.',
        demo: live({ n: 29, size: 12 }, (s) => {
          const left = s.n % s.size;
          return `<div class="row">${stepper(s, 'n', 0, 48, 1, 'eggs')}${stepper(s, 'size', 4, 12, 1, 'carton holds')}</div>` +
            `<div class="dots" style="grid-template-columns:repeat(${s.size},16px)">${Array.from({ length: s.n }, (_, i) => `<i class="${i >= s.n - left ? 'left' : ''}"></i>`).join('')}</div><p class="rule">${s.n} mod ${s.size} is ${left}</p>`;
        }) },
      { text: 'With cartons of 6 you can have 5 left over, but never 6, because 6 fills a carton. Keep adding eggs. The leftovers climb to 5 and drop back to 0, over and over.',
        demo: live({ n: 0 }, (s) => `<div class="ring">${Array.from({ length: 6 }, (_, i) => {
          const a = i / 6 * 6.283 - 1.571;
          return `<b class="${i === s.n % 6 ? 'on' : ''}" style="left:${50 + 40 * Math.cos(a)}%;top:${50 + 40 * Math.sin(a)}%">${i}</b>`;
        }).join('')}<output>${s.n} eggs</output></div><p class="rule">${s.n} mod 6 is ${s.n % 6}</p><div class="row">${btn('go', '', 'Add an egg')}</div>`, { go: (s) => { s.n++; } }) },
    ],
  },
  {
    id: 'compare', title: 'Questions with yes-or-no answers', who: 'Dr. Kwan', cls: 'science',
    pages: [
      { text: 'Is this sample frozen? You already know how to answer that. The tablet does it the same way: it compares the temperature with 0. What comes out isn’t a number. It’s true or false.',
        demo: live({ temp: -4 }, (s) => `<div class="row">${stepper(s, 'temp', -8, 8)}</div><div class="table">${[['temp < 0', 'colder than 0', s.temp < 0], ['temp > 0', 'warmer than 0', s.temp > 0], ['temp = 0', 'exactly 0', s.temp === 0], ['temp ≤ 0', '0 or colder', s.temp <= 0], ['temp ≥ 0', '0 or warmer', s.temp >= 0]]
          .map(([x, w, v]) => `<b>${esc(x)}</b><span>${w}</span>${lamp(v)}`).join('')}</div>`) },
      { text: `So now there are two kinds of thing on your tablet. ${INT} is a whole number. ${BOOL} is true or false. The kind matters, because some steps only make sense with one of them. Try taking 5 away from each of these.`,
        demo: live({ v: null }, (s) => `<div class="slot t-Int ${typeof s.v === 'boolean' ? 'no' : ''}"><span>${s.v === null ? '?' : s.v}</span> − 5</div>` +
          `<div class="row">${[12, true, -4, false].map((v) => btn('put', String(v), String(v), s.v === v)).join('')}</div>` +
          `<p class="say" role="status">${s.v === null ? '&nbsp;' : typeof s.v === 'boolean' ? `“${s.v ? 'Yes' : 'No'}” take away 5? The tablet won’t offer you that step.` : `${s.v} − 5 is ${s.v - 5}. Fine.`}</p>`,
        { put: (s, v) => { s.v = v === 'true' ? true : v === 'false' ? false : +v; } }) },
      { text: 'From now on your tablet writes the kind next to every name, so you can tell what goes in and what comes out before you start. Tap the parts.',
        demo: live({ k: 'input' }, (s) => {
          const parts = { let: ['let', '“Here’s a rule.”'], name: ['frozen', 'What the rule is called.'], input: [`(temp: ${INT})`, 'What goes in. It’s called temp, and it’s a whole number.'],
            out: [`: ${BOOL}`, 'What comes out: true or false.'], eq: ['=', '“And here’s how it works.” Your steps go underneath.'] };
          return `<div class="sig">${Object.entries(parts).map(([k, [t]]) => btn('see', k, t, s.k === k)).join('')}</div><p class="say" role="status">${parts[s.k][1]}</p>`;
        }, { see: (s, k) => { s.k = k; } }) },
    ],
  },
  {
    id: 'choose', title: 'Then and else', who: 'Mr. Bell', cls: 'english',
    pages: [
      { text: `A true or a false isn’t much use until something happens because of it. choose takes a ${BOOL} and picks a side: “then” for true, “else” for false. Change the weather.`,
        demo: live({ r: true }, (s) => `<div class="row">It’s raining: ${btn('flip', '', lamp(s.r))}</div><div class="fork"><p class="${s.r ? 'on' : ''}">then <b>bring a coat</b></p><p class="${s.r ? '' : 'on'}">else <b>wear a hat</b></p></div>`, { flip: (s) => { s.r = !s.r; } }) },
      { text: 'Two sides, but this cinema has three prices. So the else asks a second question. You only reach it when the first answer was false. Find an age for each price.',
        demo: live({ age: 11 }, (s) => {
          const kid = s.age < 13, old = s.age >= 65;
          return `<div class="row">${stepper(s, 'age', 3, 75, 4)}</div><div class="tape"><div><b>age &lt; 13</b><output>${kid}</output></div></div>` +
            `<div class="fork"><p class="${kid ? 'on' : ''}">then <b>$8</b></p><p class="${kid ? '' : 'on'}">else: age ≥ 65?<br>${kid ? 'never asked' : old ? 'true, so <b>$9</b>' : 'false, so <b>$12</b>'}</p></div>`;
        }) },
    ],
  },
  {
    id: 'logic', title: 'Or, and, and where to stop', who: 'Mr. Abbott', cls: 'history',
    pages: [
      { text: 'Here is half of the charter: “owns land or pays the tax.” With “or”, one true side is enough. With “and”, you need both. Flip the switches.',
        demo: live({ a: true, b: false }, (s) => `<div class="row">owns land ${btn('f', 'a', lamp(s.a))} pays the tax ${btn('f', 'b', lamp(s.b))}</div><div class="table three"><b>land or tax</b><span></span>${lamp(s.a || s.b)}<b>land and tax</b><span></span>${lamp(s.a && s.b)}<b>land not</b><span></span>${lamp(!s.a)}</div>`, { f: (s, k) => { s[k] = !s[k]; } }) },
      { text: 'The other half says “so long as they are 21.” The clerk thought that was only about the tax. The council meant it for everybody. Find someone they’d disagree about.',
        demo: live({ land: false, tax: true, old: true }, (s) => {
          const clerk = s.land || (s.tax && s.old), council = (s.land || s.tax) && s.old;
          return `<div class="row">${[['land', 'owns land'], ['tax', 'pays the tax'], ['old', 'is 21']].map(([k, t]) => btn('f', k, t, s[k])).join('')}</div>` +
            `<div class="table"><b>the clerk</b><span>land or (tax and 21)</span>${lamp(clerk)}<b>the council</b><span>(land or tax) and 21</span>${lamp(council)}</div>` +
            `<p class="say" role="status">${clerk === council ? 'They agree about this one.' : 'There. The clerk lets this child vote.'}</p>`;
        }, { f: (s, k) => { s[k] = !s[k]; } }) },
      { text: 'Your tablet reads strictly left to right, and each step works on everything before it. So “land or tax and 21” means what the council meant.',
        demo: live({ at: 1 }, (s) => {
          const rows = [['land', 'true'], ['or tax', 'true'], ['and (age ≥ 21)', 'false']].slice(0, s.at);
          return `<p class="rule">Ruth: owns land, no tax, age 10</p><div class="tape">${rows.map(([a, b]) => `<div><b>${esc(a)}</b><output>${b}</output></div>`).join('')}</div><div class="row">` +
            (s.at < 3 ? btn('more', '', 'Next step') : btn('back', '', 'Start over')) + '</div>';
        }, { more: (s) => { s.at++; }, back: (s) => { s.at = 1; } }) },
    ],
  },
  {
    id: 'state', title: 'The screen is a grid of numbers', who: 'Dex', icon: 'st',
    pages: [
      { text: 'This game doesn’t know what a bike is. It has a grid of numbers, and it colours them in. 0 is empty, 1 is your trail, 2 is theirs. Tap some squares, then show the numbers.',
        demo: live({ g: [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0], raw: false }, (s) => `<div class="cells">${s.g.map((v, i) => `<button type="button" data-do="hit" data-v="${i}" class="c${s.raw ? 'n' : v}" aria-label="square ${i % 5}, ${Math.floor(i / 5)} is ${v}">${s.raw ? v : ''}</button>`).join('')}</div><div class="row">${btn('raw', '', s.raw ? 'Show the colours' : 'Show the numbers')}</div>`,
          { hit: (s, i) => { s.g[i] = (s.g[i] + 1) % 3; }, raw: (s) => { s.raw = !s.raw; } }) },
      { text: 'So “did I crash?” is a question about a few numbers. x counts across and y counts down, both from 0. This screen’s size is 4. Tap a square on it, then one just off each edge.',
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
