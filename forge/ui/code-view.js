// Draws the program: the signature, the let lines, then the main chain as a
// column of steps with the running value and its type shape on the right.
import { OPS, stepOut } from '../lang/ops.js';
import { endAt } from '../lang/ast.js';
import { headType, chainType } from '../lang/typing.js';
import { format } from '../lang/values.js';
import { esc, shape, typeName, isPlain } from './icons.js';

/** ctx = { sheet, prog, cur, trace } */
export function renderCode(ctx) {
  const { sheet, prog } = ctx;
  const lets = prog.lets.map((l, i) =>
    `<div class="ln let" data-c="${l.body.id}" data-at="${endAt(l.body)}" data-hk="let:${esc(l.name)}:">` +
    `<div class="cd"><b class="kw">let</b><b class="nm">${esc(l.name)}</b><b class="kw">=</b>${inner(ctx, l.body, null, i, true)}</div>` +
    `${valueCell(chainType(sheet, prog, l.body, i), ctx.trace[l.id])}</div>`).join('');
  const sig = sheet.params.map(([p, t]) => `<span class="prm t-${t}">${shape(t)}${esc(p)}${isPlain() ? '' : ': ' + t}</span>`).join('');
  if (isPlain()) {
    return `<div class="head plain"><span class="fn">${esc(sheet.fn)}</span><span>takes</span>${sig}<span>and answers with a</span>` +
      `<span class="prm t-${sheet.ret}">${shape(sheet.ret)}${typeName(sheet.ret)}</span></div><div class="bd">${lets}${mainChain(ctx)}</div>`;
  }
  return `<div class="head"><span class="k">let</span><span class="fn">${esc(sheet.fn)}</span>${sig}<span>:</span>` +
    `<span class="prm t-${sheet.ret}">${shape(sheet.ret)}${sheet.ret}</span><span class="k">=</span></div>` +
    `<div class="bd">${lets}${mainChain(ctx)}</div>`;
}

const shapeOf = (t) => `${isPlain() ? 'a ' : ''}<span class="t-${t} ty">${shape(t)}${typeName(t)}</span>`;

function valueCell(t, v) {
  return `<span class="val${v === undefined ? ' no' : ''}"><span class="t-${t || 'any'}">${shape(t)}</span>` +
    `<b>${v === undefined ? '…' : esc(format(v))}</b></span>`;
}

function head(ctx, ch, expected, root) {
  const h = ch.head, here = ctx.cur.c === ch.id;
  const at = `data-c="${ch.id}" data-at="${h.k === 'hole' ? 0 : 1}"`;
  if (h.k === 'hole') {
    const sel = here && ctx.cur.at === 0;
    return `<span class="hole t-${expected || 'any'}${sel ? ' sel' : ''}" ${at} data-hk="hole">` +
      `${sel ? '<i class="cur"></i>' : ''}${expected ? shape(expected) + typeName(expected) : 'start'}</span>`;
  }
  const pre = here && ctx.cur.at >= 1 ? ' pre' : '';
  if (h.k === 'rec') {
    return `<span class="rec${pre}" ${at} data-hk="rec"><b class="kw">{ top =</b>${inner(ctx, h.top, 'Int', root)}` +
      `<b class="kw">bottom =</b>${inner(ctx, h.bottom, 'Int', root)}<b class="kw">}</b></span>`;
  }
  const t = headType(ctx.sheet, ctx.prog, h, root);
  const text = h.k === 'str' ? `"${esc(h.v)}"` : h.k === 'field' ? `${esc(h.v)}.${h.f}` : esc(h.v);
  return `<span class="tok c-${t || 'any'}${pre}" ${at} data-hk="${h.k}:${esc(h.v)}:${h.f || ''}">${text}</span>`;
}

function inlineStep(ctx, ch, s, i, root, bad) {
  const at = `data-c="${ch.id}" data-at="${i + 2}" data-hk="op:${esc(s.op)}"`;
  const pre = ctx.cur.c === ch.id && i + 2 <= ctx.cur.at ? ' pre' : '';
  if (s.op === 'choose') {
    const brs = [0, 1].map((j) => `<span class="br"><b class="kw">${j ? 'else' : 'then'}</b>${inner(ctx, s.br[j], s.t, root)}</span>`).join('');
    return `<span class="st${pre}${bad}" ${at}><b class="op g-choose">choose</b><span class="brs">${brs}</span></span>`;
  }
  const op = OPS[s.op];
  return `<span class="st${pre}${bad}" ${at}><b class="op g-${op.group}">${esc(s.op)}</b>${s.arg ? inner(ctx, s.arg, op.arg, root) : ''}</span>`;
}

/** A chain drawn inline (inside an argument, branch, record field or let). */
function inner(ctx, ch, expected, root, topLevel) {
  const parts = [head(ctx, ch, expected, root)];
  let t = headType(ctx.sheet, ctx.prog, ch.head, root);
  ch.steps.forEach((s, i) => {
    parts.push(inlineStep(ctx, ch, s, i, root, t && OPS[s.op].in !== t ? ' bad' : ''));
    t = stepOut(s);
  });
  if (ctx.cur.c === ch.id && ctx.cur.at >= 1) parts.splice(ctx.cur.at, 0, '<i class="cur"></i>');
  if (topLevel || !ch.steps.length) return parts.join('');
  return `<span class="box${expected && t && t !== expected ? ' bad' : ''}" data-c="${ch.id}" data-at="${ch.steps.length + 1}">${parts.join('')}</span>`;
}

/** The main chain, one row per step. */
function mainChain(ctx) {
  const { sheet, prog, cur, trace } = ctx, ch = prog.main, root = prog.lets.length, here = cur.c === ch.id;
  let t = headType(sheet, prog, ch.head, root);
  const pre = (n) => (here && cur.at >= 1 && n <= cur.at ? ' pre' : '');
  const caret = (n) => (here && cur.at === n && n < ch.steps.length + 1 ? '<i class="cur"></i>' : '');
  const rows = [`<div class="ln${pre(1)}" data-c="${ch.id}" data-at="${ch.head.k === 'hole' ? 0 : 1}"><div class="cd">${head(ctx, ch, null, root)}${caret(1)}</div>` +
    `${ch.head.k === 'hole' ? '<span></span>' : valueCell(t, trace[ch.id])}</div>`];
  ch.steps.forEach((s, i) => {
    const op = OPS[s.op], bad = t && op.in !== t ? ' bad' : '', n = i + 2;
    t = stepOut(s);
    let body;
    if (s.op === 'choose') {
      const went = trace[s.id + 'b'];
      body = `<b class="op g-choose">choose</b><div class="brs">${[0, 1].map((j) =>
        `<div class="br${went === undefined ? '' : went === j ? ' on' : ' off'}"><b class="kw">${j ? 'else' : 'then'}</b>${inner(ctx, s.br[j], s.t, root)}</div>`).join('')}</div>`;
    } else {
      body = `<b class="op g-${op.group}">${esc(s.op)}</b>${s.arg ? inner(ctx, s.arg, op.arg, root) : ''}`;
    }
    rows.push(`<div class="ln step${pre(n)}${bad}" data-c="${ch.id}" data-at="${n}" data-hk="op:${esc(s.op)}"><div class="cd">${body}${caret(n)}</div>${valueCell(t, trace[s.id])}</div>`);
  });
  if (here && cur.at === ch.steps.length + 1 && cur.at >= 1) {
    rows.push(`<div class="ln curln" data-c="${ch.id}" data-at="${cur.at}"><div class="cd"><i class="cur"></i><span class="ghost">next step goes here</span></div></div>`);
  }
  const end = chainType(sheet, prog, ch, root), r = sheet.ret;
  const msg = end === r ? `✓ The answer is ${shapeOf(r)}`
    : end ? `This makes ${shapeOf(end)}. The answer needs ${shapeOf(r)}`
      : `The answer needs ${shapeOf(r)}`;
  rows.push(`<div class="sock ${end ? (end === r ? 'ok' : 'no') : ''}" data-c="${ch.id}" data-at="${endAt(ch)}">${msg}</div>`);
  return rows.join('');
}
