// The tools under the program: what can go at the cursor, small enough to see
// at once, and pickable by typing. menuAt() already only offers what fits.
import { OPS, OP_HELP } from '../forge/lang/ops.js';
import { esc, shape, typeName } from '../forge/ui/icons.js';

const ty = (t) => `<span class="ty t-${t}">${shape(t)}${typeName(t)}</span>`;
const MOUSE = typeof matchMedia === 'function' && !matchMedia('(pointer:coarse)').matches;

/** What you can type for a key, besides its own name. */
const TYPED = { '−': '-', '×': '*', '÷': '/', '≠': '!=', '≤': '<=', '≥': '>=' };
export const OP_FOR_KEY = { '+': '+', '-': '−', '*': '×', '/': '÷', '%': 'mod', '=': '=', '<': '<', '>': '>', '!': '≠' };

const label = (s) => `<span class="plab">${s}</span>`;
const button = (cls, a, v, key, title, html, more = '') => `<button class="pk ${cls}" data-a="${a}" data-v="${esc(v)}" data-key="${esc(key)}" title="${esc(title)}"${more}>${html}</button>`;

function valueChip(x, stay) {
  const name = x.v + (x.f ? '.' + x.f : '');
  return button(`var t-${x.t} c-${x.t}`, x.a, x.v, name, `${name}, one of the inputs or names`, shape(x.t) + esc(name),
    (x.f ? ` data-f="${x.f}"` : '') + (stay ? ' data-stay="1"' : '') + ` data-help="${x.a}:${esc(x.v)}:${x.f || ''}"`);
}
function opKey({ op, t }) {
  const [short, long, ex] = OP_HELP[op], word = short !== op && op !== 'mod' ? `<small>${short}</small>` : '';
  return button('op g-' + OPS[op].group, 'op', op, TYPED[op] || op, `${long} ${ex}${TYPED[op] || op.length === 1 ? ` (type ${TYPED[op] || op})` : ''}`,
    `<b>${esc(op)}</b>${word}`, `${t ? ` data-t="${t}"` : ''} data-help="op:${esc(op)}"`);
}

/** Title for the bar above the keys. */
export function paletteTitle(m) {
  if (m.kind === 'start') return m.strict ? `Needs ${ty(m.expected)}` : 'Start with';
  return `Next step for ${m.type ? ty(m.type) : 'this'}`;
}

/** done: text for the "finished with this box" key, or null */
export function renderPalette({ sheet, menu: m, nums, done, nameable }) {
  let h = '';
  if (m.kind === 'start') {
    if (m.inputs.length) h += `<div class="pg">${label('Inputs')}${m.inputs.map((x) => valueChip(x)).join('')}</div>`;
    if (m.compare.length) h += `<div class="pg">${label('Compare')}${m.compare.map((x) => valueChip(x, true)).join('')}</div>`;
    if (m.numbers) h += `<div class="pg">${label('Numbers')}${nums.map((v) => button('', 'num', v, '', 'The number ' + v, v, ' data-help="num::"')).join('')}${button('ui', 'pad', '', '', 'Just start typing digits', 'Other…', ' data-help="num::"')}</div>`;
    if (m.words) h += `<div class="pg">${label('Words')}${m.words.map((v) => button('var t-Text c-Text', 'str', v, v, v, `"${esc(v)}"`, ' data-help="str::"')).join('')}</div>`;
    if (m.bools) h += `<div class="pg">${label('Bool')}${['true', 'false'].map((v) => button('var t-Bool c-Bool', 'bool', v, v, v, v, ' data-help="bool::"')).join('')}</div>`;
    if (m.canName && !sheet.simple) h += `<div class="pg">${button('soft', 'newname', '', '', 'Work something out on its own line first', '+ let', ' data-help="newname::"')}</div>`;
  } else {
    for (const g of m.groups) h += `<div class="pg">${label(g.label)}${g.keys.map(opKey).join('')}</div>`;
    if (!m.groups.length && !done) h += '<p class="tip">No more steps fit here. Go back, or click somewhere else in the program.</p>';
    const extra = (done ? button('ui', 'done', '', '', 'Enter', `${esc(done)} <kbd>↵</kbd>`, ' data-help="out::"') : '') +
      (nameable && !sheet.simple ? button('soft', 'nameit', '', '', `Give a name to ${nameable}`, 'Name it', ' data-help="nameit::"') : '');
    if (extra) h += `<div class="pg">${extra}</div>`;
  }
  if (sheet.simple && MOUSE) h += '<p class="tip">You can type instead of clicking. Letters find a name, digits make a number, Enter picks it, and arrow keys move around.</p>';
  return `<div class="pal">${h}</div>`;
}
