// Math Forge inside the game. The left part of the panel is a window onto the
// map, where the machine keeps running on whatever the program says right now.
// Adapted from editor/src/ui/app.js; the language, menus and drawing
// come from forge/.
import { num, ref, field, str, bool, rec, hole, endAt, findChain } from '../forge/lang/ast.js';
import { gradeAll, traceRun, run } from '../forge/lang/eval.js';
import { format } from '../forge/lang/values.js';
import { checkGenerated, describeInputs } from '../forge/check/generate.js';
import * as W from '../forge/editor/workspace.js';
import { renderCode } from '../forge/ui/code-view.js';
import { renderToolbox } from '../forge/ui/toolbox.js';
import { menuAt } from '../forge/editor/menu.js';
import { expectedType, chainType } from '../forge/lang/typing.js';
import { OPS } from '../forge/lang/ops.js';
import { esc, STAR, setPlainTypes } from '../forge/ui/icons.js';
import { renderPalette, paletteTitle, OP_FOR_KEY } from './palette.js';

const LIVE = -1;
const STATUS = { ok: ['ok', '✓'], wait: ['wait', '…'], near: ['near', '≈'], err: ['err', '!'], bad: ['bad2', '✗'] };
const $ = (s) => document.querySelector(s);

/** Does this program pass every hand-picked and generated check? */
export function passes(sheet, prog) {
  const gen = checkGenerated(sheet, prog);
  return gradeAll(sheet, prog).every((r) => r.s === 'ok') && gen.passed === gen.total;
}

/**
 * host: sheet(id), workspace(id), lockNote(id) (text or ''), knowsTypes(), explain(id),
 *       onPass(id), onClose(id), changed()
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

    $('#fclose').textContent = passing ? '‹ Done' : '‹ School';
    $('#fclose').classList.toggle('done', passing);
    setPlainTypes(!host.knowsTypes());
    $('#fname').textContent = s.name;
    $('#sheet').innerHTML = `<span>${esc(s.prompt)}</span>` + (passing ? `<span class="stamp${pop ? ' pop' : ''}">${STAR}<b>Fixed!</b></span>` : '');
    $('#code').innerHTML = (s.note ? `<p class="fnote">${esc(s.note)}</p>` : '') + renderCode({ sheet: s, prog: w.prog, cur: w.cur, trace });
    $('#checks').innerHTML = checksHTML(s, hand, gen, passing);
    const plainMenu = G.mode === 'main' && !G.card, m = menuAt(s, w.prog, w.cur), note = host.lockNote(id);
    $('#ptitle').innerHTML = G.help ? 'Click anything to see what it does' : plainMenu ? paletteTitle(m) : '';
    $('#tool').innerHTML = plainMenu
      ? (note ? `<p class="locknote">${esc(note)}</p>` : '') + renderPalette({ sheet: s, menu: m, nums: G.nums, done: doneText(m), nameable: m.nameable })
      : renderToolbox({ G, sheet: s, w, trace, exampleLabel: describeInputs(s, inputs), exampleInputs: inputs });
    showTyped();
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

  // ---- moving and typing
  /** What the "finished here" key says, or null when there's no box to leave. */
  function doneText(m) {
    if (m.kind !== 'next' || !m.canBackOut) return null;
    const p = m.info.par;
    if (m.type !== m.expected) return null;
    return p.k === 'br' && p.w === 0 ? 'Now the else' : 'Done here';
  }
  function leave(w) {
    const info = findChain(w.prog, w.cur.c), p = info.par;
    if (p.k === 'br' && p.w === 0) { const other = p.ch.steps[p.i].br[1]; w.cur = { c: other.id, at: endAt(other) }; } else w.cur = W.outOf(info);
  }
  /**
   * Put a value at the cursor. In a then or an else the cursor stays, since
   * there's often more to do; a finished comparison hops out of its box, so
   * "or x < 0 or y < 0" reads and builds straight across.
   */
  function put(head, stay) {
    doEdit((w) => {
      const inBranch = findChain(w.prog, w.cur.c).par.k === 'br';
      W.fill(w, head, stay || inBranch);
      const now = findChain(w.prog, w.cur.c), s = sheet();
      if (!stay && now.par.k === 'arg' && w.cur.at === endAt(now.ch) && expectedType(s, now) === 'Bool' && chainType(s, w.prog, now.ch, now.root) === 'Bool') w.cur = W.outOf(now);
    });
  }
  /** Every place the cursor can be, in reading order. */
  function stops() {
    const out = [], walk = (ch) => {
      if (ch.head.k === 'hole') out.push({ c: ch.id, at: 0 });
      else { if (ch.head.k === 'rec') { walk(ch.head.top); walk(ch.head.bottom); } out.push({ c: ch.id, at: 1 }); }
      ch.steps.forEach((st, i) => { if (st.arg) walk(st.arg); if (st.br) st.br.forEach(walk); out.push({ c: ch.id, at: i + 2 }); });
    };
    ws().prog.lets.forEach((l) => walk(l.body));
    walk(ws().prog.main);
    return out;
  }
  function move(by, lines) {
    const w = ws(), main = w.prog.main.id, all = stops(), i = all.findIndex((p) => p.c === w.cur.c && p.at === w.cur.at);
    let j = i + by;
    if (lines) while (all[j] && all[j].c !== main && !w.prog.lets.some((l) => l.body.id === all[j].c)) j += by;
    if (all[j]) w.cur = all[j];
  }
  function nextHole() {
    const w = ws(), all = stops(), i = all.findIndex((p) => p.c === w.cur.c && p.at === w.cur.at);
    const h = [...all.slice(i + 1), ...all.slice(0, i)].find((p) => p.at === 0);
    if (h) w.cur = h; else w.cur = { c: w.prog.main.id, at: endAt(w.prog.main) };
  }
  const matches = () => [...document.querySelectorAll('#tool [data-key]')].filter((b) => G.typed && b.dataset.key.toLowerCase().startsWith(G.typed));
  function showTyped() {
    const hit = matches();
    $('#typed').textContent = G.typed;
    $('#typed').hidden = !G.typed;
    document.querySelectorAll('#tool .pk').forEach((b) => { b.classList.toggle('dim', !!G.typed && !hit.includes(b)); b.classList.toggle('first', b === hit[0]); });
  }
  function pickTyped() {
    const b = matches().sort((a, c) => a.dataset.key.length - c.dataset.key.length)[0];
    G.typed = '';
    if (b) { act(b.dataset.a, b.dataset.v, { ...b.dataset }); return true; }
    return false;
  }
  /** Type an operator sign. Two-part signs (<=) fix up the one just typed. */
  function typeSign(k) {
    const w = ws(), info = findChain(w.prog, w.cur.c), p = info.par;
    if (k === '=' && w.cur.at === 0 && p.k === 'arg') {
      const st = p.ch.steps[p.i], up = { '<': '≤', '>': '≥', '≠': '≠' }[st.op];
      if (up) { doEdit((x) => { findChain(x.prog, p.ch.id).ch.steps[p.i].op = up; }); return; }
    }
    const op = OP_FOR_KEY[k], b = [...document.querySelectorAll('#tool [data-a=op]')].find((x) => x.dataset.v === op);
    if (b) act('op', op, { ...b.dataset });
    else if (!sheet().tools.includes(op)) say(OPS[op] && !host.has(op) ? `You don’t have ${op} yet` : `This one doesn’t use ${op}`);
    else say(`${op} doesn’t fit here`);
  }
  function typeKey(e) {
    const k = e.key;
    if (G.mode === 'pad') {
      if (/^[0-9]$/.test(k)) act('key', k);
      else if (k === 'Enter' || k === 'Tab' || k === ' ') act('use');
      else if (k in OP_FOR_KEY) { act('use'); render(); typeSign(k); } else return false;
      return true;
    }
    if (G.mode !== 'main' || G.card) return false;
    if (/^[0-9]$/.test(k)) {
      if (menuAt(sheet(), ws().prog, ws().cur).numbers) { act('pad'); act('key', k); } else say('A number can’t go here. Pick a step first.');
    } else if (/^[a-z]$/i.test(k)) {
      const was = G.typed;
      G.typed += k.toLowerCase();
      const hit = matches();
      if (!hit.length) { G.typed = was; say(`Nothing that fits here starts with “${was}${k}”`); } else if (hit.length === 1 && hit[0].dataset.key.toLowerCase() === G.typed) pickTyped();
    } else if (k in OP_FOR_KEY) { if (G.typed) { pickTyped(); render(); } typeSign(k); }
    else if (k === 'Enter' || k === ' ') {
      if (G.typed) pickTyped();
      else if (doneText(menuAt(sheet(), ws().prog, ws().cur))) leave(ws());
      else return k === ' ';
    } else if (k === 'Tab') { if (G.typed) pickTyped(); else nextHole(); }
    else if (k === 'ArrowRight') move(1); else if (k === 'ArrowLeft') move(-1);
    else if (k === 'ArrowDown') move(1, true); else if (k === 'ArrowUp') move(-1, true);
    else return false;
    return true;
  }

  function checksHTML(s, hand, gen, passing) {
    const nOk = hand.filter((r) => r.s === 'ok').length;
    const text = (r) => r.s === 'ok' ? 'right!' : r.s === 'wait' ? r.m || 'not finished' : r.s === 'err' ? r.m : `got ${format(r.v)}`;
    let h = `<button class="chk live${G.ex === LIVE ? ' on' : ''}" data-ex="${LIVE}" id="livechk">${liveChip(s)}</button>` +
      `<div class="ctl">${passing ? 'All right!' : `Checks: ${nOk} of ${hand.length} right`}<small>${esc(s.params.map((p) => p[0]).join(', '))} → ${esc(s.fn)}</small></div>`;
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
    G.typed = '';
    switch (a) {
      case 'var': put(ref(v), !!d.stay); break;
      case 'field': doEdit((x) => W.fill(x, field(v, d.f))); break;
      case 'num': put(num(+v)); break;
      case 'str': put(str(v)); break;
      case 'bool': put(bool(v === 'true')); break;
      case 'done': leave(w); break;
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
          put(num(x));
        } else G.mode = 'main';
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
    if (G.typed) { G.typed = G.typed.slice(0, -1); return; }
    if (G.mode === 'pad' && !G.pad) { G.mode = 'main'; return; }
    if (G.mode === 'pad') { G.pad = G.pad.slice(0, -1); return; }
    G.mode = 'main';
    doEdit(W.backspace);
  }

  $('#tool').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const d = { ...b.dataset };
    if (G.help && d.help) G.card = { k: d.help, use: d }; else act(d.a, d.v, d);
    b.blur();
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
    G.mode = 'main'; G.naming = null; G.typed = '';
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
  $('#fwhy').addEventListener('click', () => host.explain(id));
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
      if (G.typed || G.help || G.card || G.mode !== 'main') { G.typed = ''; G.help = false; G.card = null; G.mode = 'main'; G.naming = null; render(); } else close();
      return;
    }
    if (e.target.closest && e.target.closest('input')) return;
    if (e.key === 'Backspace') { e.preventDefault(); backspace(); render(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) W.redo(ws()); else W.undo(ws());
      G.mode = 'main';
      render();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) && typeKey(e)) { e.preventDefault(); render(); }
  });

  function open(machine) {
    id = machine; liveInputs = null;
    G = { ex: LIVE, mode: 'main', pad: '', nums: [...(sheet().nums || [1, 0])], help: false, card: null, naming: null, typed: '' };
    wasPassing = passes(sheet(), ws().prog);
    root.hidden = false;
    $('#ftoast').hidden = true;
    render();
    if (document.activeElement) document.activeElement.blur();
  }
  function close() {
    const was = id;
    id = null; root.hidden = true;
    clearInterval(runTimer);
    host.onClose(was);
  }
  return { open, close, live, redraw: () => { if (id) render(); }, id: () => id, toast: say, view: () => $('#fview').getBoundingClientRect() };
}
