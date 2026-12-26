// The right-hand toolbox: start menu, step keys, number pad, naming and help.
import { OPS, OP_HELP } from '../lang/ops.js';
import { TYPE_WORDS, format } from '../lang/values.js';
import { chainText } from '../lang/ast.js';
import { menuAt } from '../editor/menu.js';
import { esc, shape, typeChip } from './icons.js';

const NAME_IDEAS = ['ones', 'leftover', 'total', 'part', 'extra', 'shared', 'half', 'big'];

const varChip = (x, stay) => `<button class="chip var t-${x.t} c-${x.t}" data-a="${x.a}" data-v="${esc(x.v)}"${stay === true ? ' data-stay="1"' : ''}${x.f ? ` data-f="${x.f}"` : ''} ` +
  `data-help="${x.a}:${esc(x.v)}:${x.f || ''}">${shape(x.t)}${esc(x.v)}${x.f ? '.' + x.f : ''}</button>`;

const keyButton = ({ op, t }) => `<button class="key g-${OPS[op].group}" data-a="op" data-v="${esc(op)}"${t ? ` data-t="${t}"` : ''} data-help="op:${esc(op)}">` +
  `<b>${esc(op)}${t ? shape(t) : ''}</b><small>${op === 'choose' ? '→ ' + t : OP_HELP[op][0]}</small></button>`;

/** app = { G, sheet, w, trace, exampleLabel, exampleInputs } */
export function renderToolbox(app) {
  const { G, sheet, w } = app;
  if (G.card) return helpCard(app);
  if (G.mode === 'pad') return numberPad(G);
  if (G.mode === 'text') return `<div class="ph"><h2>Type some words</h2></div><div class="pb"><button class="back" data-a="pback">‹ Back</button>` +
    `<form class="tf" id="tf"><input id="word" maxlength="24" autocomplete="off" aria-label="Words"><button class="btn pri">Use</button></form></div>`;
  if (G.mode === 'name') return naming(app);
  const m = menuAt(sheet, w.prog, w.cur);
  return m.kind === 'start' ? startMenu(app, m) : nextMenu(app, m);
}

function numberPad(G) {
  const keys = ['7', '8', '9', '⌫', '4', '5', '6', '0', '1', '2', '3', 'Use'].map((k) =>
    k === 'Use' ? `<button class="use" data-a="use"${G.pad ? '' : ' disabled'}>Use</button>`
      : k === '⌫' ? '<button data-a="del" aria-label="Delete digit">⌫</button>'
        : `<button data-a="key" data-v="${k}">${k}</button>`).join('');
  return `<div class="ph"><h2>Type a number</h2><div class="hint">It goes where the cursor is.</div></div><div class="pb">` +
    `<div class="prow"><button class="back" data-a="pback">‹ Back</button><span class="disp">${G.pad || '&nbsp;'}</span></div><div class="pad">${keys}</div></div>`;
}

function naming(app) {
  const { G, sheet, w } = app, folding = G.naming === 'fold';
  const ideas = NAME_IDEAS.filter((n) => !w.prog.lets.some((l) => l.name === n) && !sheet.params.some((p) => p[0] === n)).slice(0, 5);
  const ch = menuAt(sheet, w.prog, w.cur).info.ch;
  const hint = folding ? `Gives a name to ${chainText(ch, w.cur.at - 1)}. Copies of it get swapped for the name too.`
    : 'Make a new name, then fill in what it stands for.';
  return `<div class="ph"><h2>Name it</h2><div class="hint">${esc(hint)}</div></div><div class="pb"><button class="back" data-a="pback">‹ Back</button>` +
    `<form class="tf" id="nf"><input id="nmin" maxlength="14" autocomplete="off" aria-label="Name" placeholder="a name"><button class="btn pri">Name it</button></form>` +
    `<div class="lab">Ideas</div><div class="chips">${ideas.map((n) => `<button class="chip" data-a="nm" data-v="${n}">${n}</button>`).join('')}</div></div>`;
}

function startMenu(app, m) {
  const { G, sheet } = app, E = m.expected, inLet = m.info.par.k === 'let';
  const title = m.strict ? `Fill ${typeChip(E)}` : inLet ? `Start ${esc(m.info.par.l.name)} with…` : 'Start with…';
  const hint = m.strict ? `Needs ${TYPE_WORDS[E]}.` : inLet ? 'Pick something to start from.'
    : `Pick something to start from. The answer needs ${TYPE_WORDS[sheet.ret]}.`;
  let h = `<div class="ph"><h2>${title}</h2><div class="hint">${hint}</div></div><div class="pb">`;
  if (m.inputs.length) h += `<div class="lab">Inputs</div><div class="chips">${m.inputs.map((x) => varChip(x)).join('')}</div>`;
  if (m.compare.length) h += `<div class="lab">Compare a number</div><div class="chips">${m.compare.map((x) => varChip(x, true)).join('')}</div>`;
  if (m.numbers) h += `<div class="lab">Numbers</div><div class="chips"><button class="chip ui" data-a="pad" data-help="num::">Type a number</button>` +
    G.nums.map((v) => `<button class="chip" data-a="num" data-v="${v}" data-help="num::">${v}</button>`).join('') + '</div>';
  if (m.words) h += `<div class="lab">Words</div><div class="chips">${m.words.map((v) =>
    `<button class="chip var t-Text c-Text" data-a="str" data-v="${esc(v)}" data-help="str::">"${esc(v)}"</button>`).join('')}<button class="chip ui" data-a="text">Type words</button></div>`;
  if (m.bools) h += `<div class="lab">True or false</div><div class="chips">${['true', 'false'].map((v) =>
    `<button class="chip var t-Bool c-Bool" data-a="bool" data-v="${v}" data-help="bool::">${v}</button>`).join('')}</div>`;
  if (m.record) h += `<div class="lab">Build</div><div class="chips"><button class="chip var t-Fraction c-Fraction" data-a="rec" data-help="rec::">${shape('Fraction')}{ top, bottom }</button></div>`;
  if (m.canName) h += '<div class="lab">Names</div><div class="chips"><button class="chip lav" data-a="newname" data-help="newname::">+ Name something first</button></div>';
  return h + '</div>';
}

function nextMenu(app, m) {
  const { w, trace } = app, ch = m.info.ch, at = w.cur.at;
  const v = trace[at === 1 ? ch.id : ch.steps[at - 2].id];
  let hint = v !== undefined ? `Right now it’s ${format(v)} (when ${app.exampleLabel}).` : 'Not worked out yet.';
  if (m.middle) hint += ' Steps you add here keep the ones below.';
  else if (m.expected && m.type && m.type !== m.expected) hint += ` It needs to end up ${TYPE_WORDS[m.expected]}.`;
  let h = `<div class="ph"><h2>Next step for ${m.type ? typeChip(m.type) : '…'}</h2><div class="hint">${esc(hint)}</div></div><div class="pb">`;
  const extra = [];
  if (m.nameable) extra.push(`<button class="chip lav" data-a="nameit" data-help="nameit::">Name it: ${esc(m.nameable)}</button>`);
  if (m.canBackOut) extra.push('<button class="chip soft" data-a="out" data-help="out::">↩ Back out of the box</button>');
  if (extra.length) h += `<div class="chips" style="margin-top:6px">${extra.join('')}</div>`;
  for (const g of m.groups) h += `<div class="lab">${g.label}</div><div class="keys">${g.keys.map(keyButton).join('')}</div>`;
  if (!m.groups.length) h += `<p class="tip">${m.type ? `Nothing on this sheet works on ${TYPE_WORDS[m.type]} here. Try ⌫ or tap somewhere else.` : 'Fill the hole first.'}</p>`;
  return h + '</div>';
}

function helpCard(app) {
  const [title, body, example] = helpText(app, app.G.card.k);
  return `<div class="ph"><h2>Help</h2><div class="hint">Tap ? again to stop.</div></div><div class="pb"><div class="card"><div class="big">${esc(title)}</div>` +
    `<p>${esc(body)}</p>${example ? `<span class="ex">${esc(example)}</span>` : ''}</div><div class="btns">` +
    `${app.G.card.use && app.G.card.use.a ? '<button class="btn pri" data-a="usecard">Use it</button>' : ''}<button class="btn" data-a="gotit">Got it</button></div></div>`;
}

const GENERAL_HELP = {
  num: ['a number', 'A number you typed. It stays the same in every check.', '10'],
  str: ['words', 'Words in quotes are an answer the machine can give.', '"even"'],
  bool: ['true or false', 'A yes-or-no value.', 'true'],
  rec: ['build a fraction', 'Makes a fraction from a top number and a bottom number.', '{ top = 3, bottom = 4 } → 3/4'],
  hole: ['a hole', 'A hole needs filling. Its shape shows what fits.', 'a ● hole takes a number'],
  newname: ['name something', 'Starts a new let line. Give it a name, then fill in what it stands for.', 'let ones = …'],
  nameit: ['name it', 'Gives a name to everything left of the cursor, and swaps any copies for the name.', 'n mod 10 → ones'],
  out: ['back out', 'Moves the cursor out of this box, back to the line it’s in.', ''],
  bk: ['backspace', 'Removes the step just left of the cursor.', ''],
  un: ['undo', 'Takes back your last change.', ''],
  re: ['redo', 'Puts back a change you undid.', ''],
  run: ['run', 'Plays the program one line at a time for the check you picked.', ''],
};

function helpText(app, key) {
  const [kind, a, b] = key.split(':'), { sheet, w } = app, inputs = app.exampleInputs;
  if (kind === 'op') return [`${a}  ·  ${OP_HELP[a][0]}`, OP_HELP[a][1], OP_HELP[a][2]];
  if (kind === 'var') {
    const i = sheet.params.findIndex((p) => p[0] === a);
    if (i >= 0) return [a, 'An input. Each check gives it a different value.', `In this check, ${a} = ${format(inputs[i])}`];
    const l = w.prog.lets.find((x) => x.name === a);
    return [a, 'A name you made. It stands for the steps after its let.', l ? `let ${a} = ${chainText(l.body)}` : ''];
  }
  if (kind === 'let') {
    const l = w.prog.lets.find((x) => x.name === a);
    return ['let', 'let gives a name to some steps, so you can use them again without doing them twice.', l ? `let ${a} = ${chainText(l.body)}` : ''];
  }
  if (kind === 'field') return [`${a}.${b}`, `The number on the ${b} of the fraction ${a}.`, `If ${a} is 3/4, ${a}.${b} → ${b === 'top' ? 3 : 4}`];
  return GENERAL_HELP[kind] || ['?', '', ''];
}
