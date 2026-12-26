// Wires the editor together: app state, drawing, and taps/keys.
import { SHEETS, sheetById } from '../sheets.js';
import { num, ref, field, str, bool, rec, hole, endAt, findChain } from '../lang/ast.js';
import { gradeAll, traceRun } from '../lang/eval.js';
import { format } from '../lang/values.js';
import { checkGenerated, describeInputs } from '../check/generate.js';
import * as W from '../editor/workspace.js';
import { renderCode } from './code-view.js';
import { renderToolbox } from './toolbox.js';
import { esc, STAR } from './icons.js';

const STORE = 'math-forge-editor-v1';
const GEN_COUNT = 200;
const $ = (s) => document.querySelector(s);

let G, toastTimer = null, runTimer = null;
const celebrated = {};

const sheet = () => sheetById(G.cur);
const ws = () => G.w[G.cur];

function freshState() {
  const w = {};
  SHEETS.forEach((s) => { w[s.id] = W.newWorkspace(s); });
  return { cur: 'round', w, ex: 0, mode: 'main', pad: '', nums: [10, 5], help: false, card: null, naming: null };
}

/** Everything the checks strip and the trace need for the current sheet. */
function evaluate(s, w) {
  const hand = gradeAll(s, w.prog);
  const gen = checkGenerated(s, w.prog, { count: GEN_COUNT });
  const examples = s.tests.map(([inputs, expected]) => ({ inputs, expected }));
  if (gen && gen.fail) examples.push({ inputs: gen.fail.inputs, expected: gen.fail.expected, found: true });
  const passing = hand.every((r) => r.s === 'ok') && (!gen || gen.passed === gen.total);
  return { hand, gen, examples, passing };
}

const sheetPasses = (s) => evaluate(s, G.w[s.id]).passing;

function toast(text) {
  if (!text) return;
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function doEdit(fn) {
  const { message } = W.edit(ws(), fn);
  toast(message);
}

// ---- drawing
function render() {
  const s = sheet(), w = ws();
  W.fixCursor(w);
  const ev = evaluate(s, w);
  if (G.ex >= ev.examples.length) G.ex = 0;
  const ex = ev.examples[G.ex];
  const trace = traceRun(s, w.prog, ex.inputs);
  const pop = ev.passing && !celebrated[G.cur];
  celebrated[G.cur] = ev.passing;

  $('#tabs').innerHTML = SHEETS.map((x) =>
    `<button class="tab${x.id === G.cur ? ' on' : ''}" data-s="${x.id}">${esc(x.tab)}${(x.id === G.cur ? ev.passing : sheetPasses(x)) ? '<span class="ck">✓</span>' : ''}</button>`).join('');
  $('#sheet').innerHTML = `<span class="no">Sheet ${SHEETS.indexOf(s) + 1}</span><span>${esc(s.prompt)}</span>` +
    (ev.passing ? `<span class="stamp${pop ? ' pop' : ''}">${STAR}<b>Done!</b></span>` : '');
  $('#code').innerHTML = renderCode({ sheet: s, prog: w.prog, cur: w.cur, trace });
  $('#checks').innerHTML = renderChecks(s, ev);

  const exampleLabel = describeInputs(s, ex.inputs);
  const tool = $('#tool');
  tool.innerHTML = renderToolbox({ G, sheet: s, w, trace, exampleLabel, exampleInputs: ex.inputs });
  $('#toolwrap').classList.toggle('helpon', G.help);
  const input = $('#word') || $('#nmin');
  if (input) try { input.focus(); } catch { /* not focusable yet */ }
  $('#un').disabled = !w.undo.length;
  $('#re').disabled = !w.redo.length;
  $('#hp').classList.toggle('on', G.help);
  const caret = document.querySelector('#code .cur');
  if (caret) try { caret.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* old browser */ }
  save();
}

const STATUS = { ok: ['ok', '✓'], wait: ['wait', '…'], near: ['near', '≈'], err: ['err', '!'], bad: ['bad2', '✗'] };

function resultText(r) {
  if (r.s === 'ok') return 'right!';
  if (r.s === 'wait') return r.m || 'not finished';
  if (r.s === 'near') return `${format(r.v)}, not lowest terms`;
  if (r.s === 'err') return r.m;
  return `got ${format(r.v)}`;
}

function renderChecks(s, ev) {
  const nOk = ev.hand.filter((r) => r.s === 'ok').length;
  let h = `<div class="ctl">${ev.passing ? 'All right!' : `Checks ${nOk}/${ev.hand.length}`}<small>tap one to trace it</small></div>`;
  h += s.tests.map(([ins, exp], i) => {
    const r = ev.hand[i], [cls, icon] = STATUS[r.s];
    return `<button class="chk ${cls}${i === G.ex ? ' on' : ''}" data-ex="${i}"><span class="dot">${icon}</span>` +
      `<span><b>${esc(ins.map(format).join(', '))} → ${esc(format(exp))}</b><span class="r">${esc(resultText(r))}</span></span></button>`;
  }).join('');
  const g = ev.gen;
  if (!g) return h;
  if (g.fail) {
    const i = ev.examples.length - 1, [cls, icon] = STATUS[g.fail.result.s];
    h += `<button class="chk gen found ${cls}${i === G.ex ? ' on' : ''}" data-ex="${i}"><span class="dot">${icon}</span>` +
      `<span><b>Found one: ${esc(g.fail.inputs.map(format).join(', '))} → ${esc(format(g.fail.expected))}</b>` +
      `<span class="r">${esc(resultText(g.fail.result))} · ${g.passed}/${g.total} random</span></span></button>`;
  } else {
    const done = g.passed === g.total;
    h += `<div class="chk gen ${done ? 'ok' : 'wait'}"><span class="dot">${done ? g.total : '…'}</span>` +
      `<span><b>${g.total} random checks</b><span class="r">${done ? 'all right!' : 'waiting for the program'}</span></span></div>`;
  }
  return h;
}

function playRun() {
  clearInterval(runTimer);
  const values = [...document.querySelectorAll('#code .val')];
  const pulse = () => {
    const c = document.querySelector(`.chk[data-ex="${G.ex}"]`);
    if (c) { c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); }
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { pulse(); return; }
  values.forEach((v) => v.classList.add('hid'));
  let i = 0;
  runTimer = setInterval(() => {
    if (i >= values.length) { clearInterval(runTimer); pulse(); return; }
    const v = values[i++], line = v.closest('.ln');
    v.classList.remove('hid');
    if (line) { line.classList.add('flash'); setTimeout(() => line.classList.remove('flash'), 380); }
  }, 420);
}

// ---- actions
function nameIt(raw) {
  const problem = W.nameProblem(sheet(), ws().prog, raw);
  if (problem) { toast(problem); return; }
  const name = String(raw).trim(), how = G.naming;
  G.mode = 'main';
  G.naming = null;
  doEdit((w) => (how === 'new' ? W.newLet(w, name) : W.fold(w, name)));
}

function act(a, v, d = {}) {
  const w = ws();
  switch (a) {
    case 'var': doEdit((x) => W.fill(x, ref(v))); break;
    case 'field': doEdit((x) => W.fill(x, field(v, d.f))); break;
    case 'num': doEdit((x) => W.fill(x, num(+v))); break;
    case 'str': doEdit((x) => W.fill(x, str(v))); break;
    case 'bool': doEdit((x) => W.fill(x, bool(v === 'true'))); break;
    case 'rec': doEdit((x) => W.fill(x, rec(hole(), hole()))); break;
    case 'op': doEdit((x) => W.addStep(x, v, d.t)); break;
    case 'pad': G.mode = 'pad'; G.pad = ''; break;
    case 'key': if (G.pad.length < 6) G.pad = (G.pad === '0' ? '' : G.pad) + v; break;
    case 'del': G.pad = G.pad.slice(0, -1); break;
    case 'use':
      if (G.pad) {
        const x = +G.pad;
        G.nums = [x, ...G.nums.filter((y) => y !== x)].slice(0, 5);
        G.mode = 'main';
        doEdit((ww) => W.fill(ww, num(x)));
      }
      break;
    case 'text': G.mode = 'text'; break;
    case 'pback': G.mode = 'main'; G.naming = null; break;
    case 'nameit': G.mode = 'name'; G.naming = 'fold'; break;
    case 'newname': G.mode = 'name'; G.naming = 'new'; break;
    case 'nm': nameIt(v); break;
    case 'out': w.cur = W.outOf(findChain(w.prog, w.cur.c)); break;
    case 'gotit': G.card = null; break;
    case 'usecard': { const u = G.card.use; G.card = null; G.help = false; act(u.a, u.v, u); break; }
  }
}

function backspaceKey() {
  if (G.mode === 'pad') { G.pad = G.pad.slice(0, -1); return; }
  G.mode = 'main';
  doEdit(W.backspace);
}

function bindEvents() {
  $('#tool').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (G.help && d.help) { G.card = { k: d.help, use: { a: d.a, v: d.v, t: d.t, f: d.f } }; render(); return; }
    act(d.a, d.v, d);
    render();
  });
  $('#tool').addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'tf') {
      const v = $('#word').value.trim();
      if (v) { G.mode = 'main'; doEdit((w) => W.fill(w, str(v))); }
    } else nameIt($('#nmin').value);
    render();
  });
  $('#code').addEventListener('click', (e) => {
    if (G.help) {
      const h = e.target.closest('[data-hk]');
      if (h) { G.card = { k: h.dataset.hk }; render(); }
      return;
    }
    const el = e.target.closest('[data-c]'), w = ws();
    w.cur = el ? { c: el.dataset.c, at: +el.dataset.at } : { c: w.prog.main.id, at: endAt(w.prog.main) };
    G.mode = 'main';
    G.naming = null;
    render();
  });
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    G.cur = b.dataset.s; G.ex = 0; G.mode = 'main'; G.card = null;
    render();
  });
  $('#checks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ex]');
    if (!b) return;
    G.ex = +b.dataset.ex;
    render();
    playRun();
  });
  $('#showme').addEventListener('click', () => {
    const s = sheet();
    doEdit((w) => { w.prog = s.solution(); w.cur = { c: w.prog.main.id, at: endAt(w.prog.main) }; });
    G.mode = 'main'; G.card = null;
    render();
  });
  document.querySelector('.keyrow').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || b.disabled) return;
    const k = b.dataset.k;
    if (G.help && k !== 'hp') { G.card = { k: k + '::' }; render(); return; }
    if (k === 'bk') backspaceKey();
    else if (k === 'un') { W.undo(ws()); G.mode = 'main'; }
    else if (k === 're') { W.redo(ws()); G.mode = 'main'; }
    else if (k === 'hp') { G.help = !G.help; G.card = null; }
    render();
    if (k === 'run') playRun();
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input')) return;
    if (e.key === 'Backspace') { e.preventDefault(); backspaceKey(); render(); }
    else if (G.mode === 'pad' && /^[0-9]$/.test(e.key)) { act('key', e.key); render(); }
    else if (G.mode === 'pad' && e.key === 'Enter') { act('use'); render(); }
    else if (e.key === 'Escape') { G.help = false; G.card = null; G.mode = 'main'; render(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) W.redo(ws()); else W.undo(ws());
      G.mode = 'main';
      render();
    }
  });
}

// ---- saving
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(G)); } catch { /* private mode */ }
}

function load() {
  try {
    const g = JSON.parse(localStorage.getItem(STORE));
    if (g && g.w && SHEETS.every((s) => g.w[s.id] && g.w[s.id].prog)) {
      g.card = null; g.mode = 'main';
      return g;
    }
  } catch { /* corrupt save: start fresh */ }
  return null;
}

export function start() {
  G = load() || freshState();
  SHEETS.forEach((s) => { try { celebrated[s.id] = sheetPasses(s); } catch { celebrated[s.id] = false; } });
  bindEvents();
  render();
  // Handy from the console: mathForge.reset()
  window.mathForge = { reset() { G = freshState(); render(); }, state: () => G };
}
