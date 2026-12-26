import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEETS } from '../src/sheets.js';
import * as W from '../src/editor/workspace.js';
import { menuAt } from '../src/editor/menu.js';
import { ref, num, chain, hole, program, chainText, programText } from '../src/lang/ast.js';
import { gradeAll } from '../src/lang/eval.js';
import { OPS } from '../src/lang/ops.js';

const sheet = (id) => SHEETS.find((s) => s.id === id);

test('building perimeter by picking from menus', () => {
  const s = sheet('perim'), w = W.newWorkspace(s);
  W.edit(w, (x) => W.fill(x, ref('length')));
  W.edit(w, (x) => W.addStep(x, '+'));
  W.edit(w, (x) => W.fill(x, ref('width'))); // cursor jumps back out of the argument
  W.edit(w, (x) => W.addStep(x, '×'));
  W.edit(w, (x) => W.fill(x, num(2)));
  assert.equal(chainText(w.prog.main), 'length + width × 2');
  assert.ok(gradeAll(s, w.prog).every((r) => r.s === 'ok'));
  assert.deepEqual(w.cur, { c: w.prog.main.id, at: 3 });
});

test('backspace removes the last step, undo and redo walk history', () => {
  const s = sheet('times'), w = W.newWorkspace(s);
  W.edit(w, (x) => W.fill(x, ref('a')));
  W.edit(w, (x) => W.addStep(x, '×'));
  W.edit(w, (x) => W.fill(x, ref('b')));
  W.edit(w, W.backspace);
  assert.equal(chainText(w.prog.main), 'a');
  W.undo(w);
  assert.equal(chainText(w.prog.main), 'a × b');
  W.redo(w);
  assert.equal(chainText(w.prog.main), 'a');
});

test('the next-step menu only offers steps that take the current type', () => {
  for (const s of SHEETS) {
    const prog = program(chain(hole()));
    const w = { prog, cur: { c: prog.main.id, at: 0 }, undo: [], redo: [] };
    W.edit(w, (x) => W.fill(x, ref(s.params[0][0])));
    const m = menuAt(s, w.prog, w.cur);
    assert.equal(m.kind, 'next');
    for (const g of m.groups) for (const k of g.keys) assert.equal(OPS[k.op].in, m.type, `${s.id}: ${k.op}`);
  }
});

test('the start menu inside an Int slot only offers Ints', () => {
  const s = sheet('addfrac'), w = W.newWorkspace(s);
  W.edit(w, (x) => W.fill(x, { k: 'rec', top: { id: 't', head: { k: 'hole' }, steps: [] }, bottom: { id: 'b', head: { k: 'hole' }, steps: [] } }));
  const m = menuAt(s, w.prog, w.cur);
  assert.equal(m.expected, 'Int');
  assert.ok(m.inputs.every((x) => x.t === 'Int'));
  assert.deepEqual(m.inputs.map((x) => `${x.v}.${x.f}`), ['a.top', 'a.bottom', 'b.top', 'b.bottom']);
});

test('Name it folds the steps into a let and swaps copies', () => {
  const s = sheet('round'), w = W.newWorkspace(s);
  w.prog = s.solution();
  // Unfold: write n mod 10 out by hand in main, then fold it again.
  w.prog.lets = [];
  const main = w.prog.main;
  main.head = ref('n');
  main.steps = [];
  W.edit(w, (x) => { x.cur = { c: main.id, at: 1 }; W.addStep(x, 'mod'); W.fill(x, num(10)); });
  const msg = W.fold(w, 'ones');
  assert.match(msg, /Named it ones/);
  assert.equal(w.prog.lets[0].name, 'ones');
  assert.equal(chainText(w.prog.lets[0].body), 'n mod 10');
  assert.equal(chainText(w.prog.main), 'ones');
});

test('names are checked', () => {
  const s = sheet('round'), w = W.newWorkspace(s);
  assert.equal(W.nameProblem(s, w.prog, 'ones'), 'ones is already taken');
  assert.equal(W.nameProblem(s, w.prog, 'n'), 'n is already taken');
  assert.equal(W.nameProblem(s, w.prog, 'mod'), 'mod is already taken');
  assert.match(W.nameProblem(s, w.prog, '2x'), /starting with a letter/);
  assert.equal(W.nameProblem(s, w.prog, 'tens'), null);
});

test('a let still in use cannot be deleted', () => {
  const s = sheet('round'), w = W.newWorkspace(s);
  const body = w.prog.lets[0].body;
  w.cur = { c: body.id, at: 0 };
  body.head = { k: 'hole' };
  body.steps = [];
  assert.equal(W.backspace(w), 'ones is still being used');
});

test('programText prints the whole function', () => {
  const s = sheet('evenodd');
  assert.equal(programText(s, s.solution()),
    'let evenOrOdd (n: Int) : Text =\n  n mod 2 = 0 choose then "even" else "odd"');
});
