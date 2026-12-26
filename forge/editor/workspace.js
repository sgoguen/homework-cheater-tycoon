// Editing a program. A workspace is { prog, cur, undo, redo } for one sheet.
// Every edit keeps the program well-formed: you can only put something where
// it fits, and the cursor always lands on the next thing to do.
import {
  chain, hole, ref, letLine, program, emptyStep, findChain, endAt, usesName,
  shapeKey, reid, chains,
} from '../lang/ast.js';
import { RESERVED } from '../lang/ops.js';

export function newWorkspace(sheet) {
  const prog = sheet.start ? sheet.start() : program(chain(hole()));
  const cur = sheet.startCursor ? sheet.startCursor(prog) : { c: prog.main.id, at: 0 };
  return { prog, cur, undo: [], redo: [] };
}

const snapshot = (w) => JSON.stringify({ prog: w.prog, cur: w.cur });

/**
 * Apply fn(w) as one undoable edit. fn may return a message for the kid.
 * Returns { changed, message }.
 */
export function edit(w, fn) {
  const before = snapshot(w);
  const message = fn(w);
  const changed = snapshot(w) !== before;
  if (changed) {
    w.undo.push(before);
    if (w.undo.length > 80) w.undo.shift();
    w.redo = [];
  }
  return { changed, message };
}

function moveHistory(w, from, to) {
  if (!w[from].length) return false;
  w[to].push(snapshot(w));
  const s = JSON.parse(w[from].pop());
  w.prog = s.prog;
  w.cur = s.cur;
  return true;
}
export const undo = (w) => moveHistory(w, 'undo', 'redo');
export const redo = (w) => moveHistory(w, 'redo', 'undo');

/** Make sure the cursor points at a chain that still exists. */
export function fixCursor(w) {
  if (!findChain(w.prog, w.cur.c)) w.cur = { c: w.prog.main.id, at: endAt(w.prog.main) };
}

/** Where the cursor goes after filling the head of a chain. */
function afterFill(info) {
  const p = info.par;
  if (p.k === 'rec') {
    const bottom = p.ch.head.bottom;
    return p.w === 0 && endAt(bottom) === 0 ? { c: bottom.id, at: 0 } : { c: p.ch.id, at: 1 };
  }
  if (p.k === 'br') {
    const other = p.ch.steps[p.i].br[1];
    return p.w === 0 && endAt(other) === 0 ? { c: other.id, at: 0 } : { c: p.ch.id, at: p.i + 2 };
  }
  if (p.k === 'arg') return { c: p.ch.id, at: p.i + 2 };
  return { c: info.ch.id, at: 1 };
}

/** Cursor position just outside the box the cursor is in. */
export function outOf(info) {
  const p = info.par;
  if (p.k === 'arg' || p.k === 'br') return { c: p.ch.id, at: p.i + 2 };
  if (p.k === 'rec') return { c: p.ch.id, at: 1 };
  return { c: info.ch.id, at: endAt(info.ch) };
}

/**
 * Fill the hole at the cursor with a head. With `stay`, the cursor stays in
 * the slot because the head still needs a step before it fits (x, then < 0).
 */
export function fill(w, head, stay = false) {
  const info = findChain(w.prog, w.cur.c);
  info.ch.head = head;
  w.cur = head.k === 'rec' ? { c: head.top.id, at: 0 } : stay ? { c: info.ch.id, at: 1 } : afterFill(info);
}

/** Insert a step at the cursor (choose needs its result type t). */
export function addStep(w, op, t) {
  const { c, at } = w.cur, ch = findChain(w.prog, c).ch, s = emptyStep(op, t);
  ch.steps.splice(at - 1, 0, s);
  w.cur = s.arg ? { c: s.arg.id, at: 0 } : s.br ? { c: s.br[0].id, at: 0 } : { c, at: at + 1 };
}

/** Remove whatever is just left of the cursor. Returns a message if nothing could go. */
export function backspace(w) {
  const { c, at } = w.cur, info = findChain(w.prog, c), ch = info.ch, p = info.par;
  if (at >= 2) { ch.steps.splice(at - 2, 1); w.cur = { c, at: at - 1 }; return; }
  if (at === 1) { ch.head = hole(); w.cur = { c, at: 0 }; return; }
  if (ch.steps.length) return 'Nothing to the left of the cursor';
  if (p.k === 'arg' || p.k === 'br') { p.ch.steps.splice(p.i, 1); w.cur = { c: p.ch.id, at: p.i + 1 }; return; }
  if (p.k === 'rec') { p.ch.head = hole(); w.cur = { c: p.ch.id, at: 0 }; return; }
  if (p.k === 'let') {
    if (usesName(w.prog, p.l.name)) return `${p.l.name} is still being used`;
    w.prog.lets.splice(w.prog.lets.indexOf(p.l), 1);
    w.cur = { c: w.prog.main.id, at: endAt(w.prog.main) };
    return;
  }
  return 'Nothing to remove here';
}

/**
 * "Name it": fold everything left of the cursor into a new let, and swap
 * any later copies of the same steps for the name.
 */
export function fold(w, name) {
  const { c, at } = w.cur, info = findChain(w.prog, c), ch = info.ch, m = at - 1;
  const prefix = { head: ch.head, steps: ch.steps.slice(0, m) }, key = shapeKey(prefix);
  const pos = info.root;
  w.prog.lets.splice(pos, 0, letLine(name, reid({ id: 'x', ...prefix })));
  ch.head = ref(name);
  ch.steps = ch.steps.slice(m);
  let swapped = 0;
  chains(w.prog).forEach(({ ch: x, root }) => {
    if (root <= pos || x === ch) return;
    if (x.steps.length >= m && shapeKey({ head: x.head, steps: x.steps.slice(0, m) }) === key) {
      x.head = ref(name);
      x.steps = x.steps.slice(m);
      swapped++;
    }
  });
  w.cur = { c: ch.id, at: 1 };
  return `Named it ${name}` + (swapped ? `, and swapped ${swapped} other cop${swapped > 1 ? 'ies' : 'y'} too` : '');
}

/** Start a new, empty let line at the end of the lets. */
export function newLet(w, name) {
  const l = letLine(name, chain(hole()));
  w.prog.lets.push(l);
  w.cur = { c: l.body.id, at: 0 };
}

/** Why a name can't be used, or null when it's fine. */
export function nameProblem(sheet, prog, raw) {
  const name = String(raw || '').trim();
  if (!/^[a-z][a-z0-9]*$/i.test(name)) return 'Use letters (and numbers), starting with a letter';
  if (RESERVED.has(name) || sheet.params.some((p) => p[0] === name) || prog.lets.some((l) => l.name === name))
    return `${name} is already taken`;
  return null;
}
