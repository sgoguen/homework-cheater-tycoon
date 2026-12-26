// Math Forge inside the game. The left part of the panel is a window onto the
// map, where the machine keeps running on whatever the program says right now.
// Adapted from math-forge-3000/src/ui/app.js; the language, menus and drawing
// come from forge/.
import { num, ref, field, str, bool, rec, hole, endAt, findChain } from '../forge/lang/ast.js';
import { gradeAll, traceRun, run } from '../forge/lang/eval.js';
import { format } from '../forge/lang/values.js';
import { checkGenerated, describeInputs } from '../forge/check/generate.js';
import * as W from '../forge/editor/workspace.js';
import { renderCode } from '../forge/ui/code-view.js';
import { renderToolbox } from '../forge/ui/toolbox.js';
import { esc, STAR } from '../forge/ui/icons.js';

const LIVE = -1;
const STATUS = { ok: ['ok', '✓'], wait: ['wait', '…'], near: ['near', '≈'], err: ['err', '!'], bad: ['bad2', '✗'] };
const $ = (s) => document.querySelector(s);

/** Does this program pass every hand-picked and generated check? */
export function passes(sheet, prog) {
  const gen = checkGenerated(sheet, prog);
  return gradeAll(sheet, prog).every((r) => r.s === 'ok') && gen.passed === gen.total;
}

/**
 * host: sheet(id), workspace(id), lockNote(id) (text or ''), onPass(id), onClose(id), changed()
 */
export function createPanel(host) {
  const root = $('#forge');
  let id = null, G = null, wasPassing = false, liveInputs = null, toastTimer = null, runTimer = null;
  const sheet = () => host.sheet(id), ws = () => host.workspace(id);

  function say(text) {
    if (!text) return;
    const el = $('#ftoast');
    el.textContent = text; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }
  const doEdit = (fn) => say(W.edit(ws(), fn).message);

  function examples(s, gen) {
    const ex = s.tests.map(([inputs]) => inputs);
    if (gen.fail) ex.push(gen.fail.inputs);
    return ex;
  }

  function liveChip(s) {
    if (!liveInputs) return '';
    const r = run(s, ws().prog, liveInputs), out = r.hole ? 'not finished' : r.error || format(r.value);
    return `<span class="dot">●</span><span><b>Live: ${esc(describeInputs(s, liveInputs))}</b><span class="r">${esc(r.hole || r.error ? out : '→ ' + out)}</span></span>`;
  }

  function render() {
    const s = sheet(), w = ws();
    W.fixCursor(w);
    const hand = gradeAll(s, w.prog), gen = checkGenerated(s, w.prog);
    const passing = hand.every((r) => r.s === 'ok') && gen.passed === gen.total, pop = passing && !wasPassing;
    wasPassing = passing;
    const exs = examples(s, gen);
    if (G.ex >= exs.length) G.ex = LIVE;
    const inputs = G.ex === LIVE ? liveInputs || exs[0] : exs[G.ex], trace = traceRun(s, w.prog, inputs);

    $('#fname').textContent = s.name;
    $('#sheet').innerHTML = `<span>${esc(s.prompt)}</span>` + (passing ? `<span class="stamp${pop ? ' pop' : ''}">${STAR}<b>Fixed!</b></span>` : '');
    $('#code').innerHTML = (s.note ? `<p class="fnote">${esc(s.note)}</p>` : '') + renderCode({ sheet: s, prog: w.prog, cur: w.cur, trace });
    $('#checks').innerHTML = checksHTML(s, hand, gen, passing);
    $('#tool').innerHTML = renderToolbox({ G, sheet: s, w, trace, exampleLabel: describeInputs(s, inputs), exampleInputs: inputs });
    const note = host.lockNote(id), body = $('#tool .pb');
    if (note && body && G.mode === 'main' && !G.card) body.insertAdjacentHTML('afterbegin', `<p class="locknote">${esc(note)}</p>`);
    $('#toolwrap').classList.toggle('helpon', G.help);
    $('#hp').classList.toggle('on', G.help);
    $('#un').disabled = !w.undo.length;
    $('#re').disabled = !w.redo.length;
    const input = $('#word') || $('#nmin');
    if (input) input.focus();
    const caret = $('#code .cur');
    if (caret) caret.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    host.changed();
    if (pop) host.onPass(id);
  }

  function checksHTML(s, hand, gen, passing) {
    const nOk = hand.filter((r) => r.s === 'ok').length;
    const text = (r) => r.s === 'ok' ? 'right!' : r.s === 'wait' ? r.m || 'not finished' : r.s === 'err' ? r.m : `got ${format(r.v)}`;
    let h = `<button class="chk live${G.ex === LIVE ? ' on' : ''}" data-ex="${LIVE}" id="livechk">${liveChip(s)}</button>` +
      `<div class="ctl">${passing ? 'All right!' : `Checks ${nOk}/${hand.length}`}<small>tap one to trace it</small></div>`;
    h += s.tests.map(([ins, exp], i) => {
      const r = hand[i], [cls, icon] = STATUS[r.s];
      return `<button class="chk ${cls}${i === G.ex ? ' on' : ''}" data-ex="${i}"><span class="dot">${icon}</span>` +
        `<span><b>${esc(ins.map(format).join(', '))} → ${esc(format(exp))}</b><span class="r">${esc(text(r))}</span></span></button>`;
    }).join('');
    if (gen.fail) {
      const i = s.tests.length, [cls, icon] = STATUS[gen.fail.result.s];
      return h + `<button class="chk gen found ${cls}${i === G.ex ? ' on' : ''}" data-ex="${i}"><span class="dot">${icon}</span>` +
        `<span><b>Found one: ${esc(gen.fail.inputs.map(format).join(', '))} → ${esc(format(gen.fail.expected))}</b>` +
        `<span class="r">${esc(text(gen.fail.result))} · ${gen.passed}/${gen.total} random</span></span></button>`;
    }
    const done = gen.passed === gen.total;
    return h + `<div class="chk gen ${done ? 'ok' : 'wait'}"><span class="dot">${done ? gen.total : '…'}</span>` +
      `<span><b>${gen.total} random checks</b><span class="r">${done ? 'all right!' : 'waiting for the program'}</span></span></div>`;
  }

  /** The machine just called the function. Show those values without redrawing what's under a finger. */
  function live(inputs) {
    if (!id) return;
    const first = !liveInputs;
    liveInputs = inputs;
    if (first && G.mode === 'main') { render(); return; }
    const s = sheet(), chip = $('#livechk');
    if (chip) chip.innerHTML = liveChip(s);
    if (G.ex !== LIVE) return;
    const w = ws(), t = document.createElement('div');
    t.innerHTML = renderCode({ sheet: s, prog: w.prog, cur: w.cur, trace: traceRun(s, w.prog, inputs) });
    for (const sel of ['.val', '.br']) {
      const now = document.querySelectorAll('#code ' + sel), next = t.querySelectorAll(sel);
      if (now.length !== next.length) return;
      now.forEach((el, i) => { if (sel === '.val') { el.className = next[i].className; el.innerHTML = next[i].innerHTML; } else el.className = next[i].className; });
    }
  }

  function playRun() {
    clearInterval(runTimer);
    const lines = [...document.querySelectorAll('#code .val')].map((v) => v.closest('.ln'));
    let i = 0;
    runTimer = setInterval(() => {
      if (i >= lines.length) { clearInterval(runTimer); return; }
      const l = lines[i++];
      l.classList.add('flash'); setTimeout(() => l.classList.remove('flash'), 380);
    }, 420);
  }

  function nameIt(raw) {
    const problem = W.nameProblem(sheet(), ws().prog, raw);
    if (problem) { say(problem); return; }
    const name = String(raw).trim(), how = G.naming;
    G.mode = 'main'; G.naming = null;
    doEdit((w) => (how === 'new' ? W.newLet(w, name) : W.fold(w, name)));
  }

  function act(a, v, d = {}) {
    const w = ws();
    switch (a) {
      case 'var': doEdit((x) => W.fill(x, ref(v), !!d.stay)); break;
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

  function backspace() {
    if (G.mode === 'pad') { G.pad = G.pad.slice(0, -1); return; }
    G.mode = 'main';
    doEdit(W.backspace);
  }

  $('#tool').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const d = { ...b.dataset };
    if (G.help && d.help) G.card = { k: d.help, use: d }; else act(d.a, d.v, d);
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
    G.mode = 'main'; G.naming = null;
    render();
  });
  $('#checks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ex]');
    if (b) { G.ex = +b.dataset.ex; render(); playRun(); }
  });
  $('#showme').addEventListener('click', () => {
    const s = sheet();
    if (!wasPassing) ws().shown = true;
    doEdit((w) => { w.prog = s.solution(); w.cur = { c: w.prog.main.id, at: endAt(w.prog.main) }; });
    G.mode = 'main'; G.card = null;
    render();
  });
  $('#fclose').addEventListener('click', () => close());
  $('#keyrow').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || b.disabled) return;
    const k = b.dataset.k;
    if (G.help && k !== 'hp') { G.card = { k: k + '::' }; render(); return; }
    if (k === 'bk') backspace();
    else if (k === 'un') { W.undo(ws()); G.mode = 'main'; }
    else if (k === 're') { W.redo(ws()); G.mode = 'main'; }
    else if (k === 'hp') { G.help = !G.help; G.card = null; }
    render();
    if (k === 'run') playRun();
  });
  document.addEventListener('keydown', (e) => {
    if (!id) return;
    if (e.key === 'Escape') {
      if (G.help || G.card || G.mode !== 'main') { G.help = false; G.card = null; G.mode = 'main'; G.naming = null; render(); } else close();
      return;
    }
    if (e.target.closest && e.target.closest('input')) return;
    if (e.key === 'Backspace') { e.preventDefault(); backspace(); render(); }
    else if (G.mode === 'pad' && /^[0-9]$/.test(e.key)) { act('key', e.key); render(); }
    else if (G.mode === 'pad' && e.key === 'Enter') { e.preventDefault(); act('use'); render(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) W.redo(ws()); else W.undo(ws());
      G.mode = 'main';
      render();
    }
  });

  function open(machine) {
    id = machine; liveInputs = null;
    G = { ex: LIVE, mode: 'main', pad: '', nums: [1, 0, ...(machine === 'mop' ? [39] : [])], help: false, card: null, naming: null };
    wasPassing = passes(sheet(), ws().prog);
    root.hidden = false;
    $('#ftoast').hidden = true;
    render();
  }
  function close() {
    const was = id;
    id = null; root.hidden = true;
    clearInterval(runTimer);
    host.onClose(was);
  }
  return { open, close, live, id: () => id, toast: say, view: () => $('#fview').getBoundingClientRect() };
}
