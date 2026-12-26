import test from 'node:test';
import assert from 'node:assert/strict';
import { MACHINES, START_KEYS, LESSONS } from '../js/machines.js';
import { passes } from '../js/panel.js';
import { IDEAS, ideaById, ideaOfClass } from '../js/ideas.js';
import { newRound, step } from '../js/bikes.js';
import { chains, program, chain, ref, num, step as St } from '../forge/lang/ast.js';

for (const m of MACHINES) {
  test(`${m.name}: the model answer passes every check`, () => assert.ok(passes(m, m.solution())));
  test(`${m.name}: it can be built from keys the classes teach`, () => {
    const keys = new Set([...START_KEYS, ...Object.values(LESSONS).flatMap((l) => l.keys)]);
    for (const { ch } of chains(m.solution())) for (const s of ch.steps) assert.ok(keys.has(s.op) && m.tools.includes(s.op), s.op);
  });
}
test('the mop bot starts out broken', () => {
  const m = MACHINES.find((x) => x.id === 'mop');
  assert.ok(!passes(m, m.start()));
});
test('a crash rule that only looks at trails is caught by the checks', () => {
  const m = MACHINES.find((x) => x.id === 'bikes');
  assert.ok(!passes(m, program(chain(ref('cell'), St('≠', num(0))))));
});
test('with no crash rule a bike drives off the screen', () => {
  const g = newRound();
  while (!g.over) step(g, () => undefined);
  assert.equal(g.over.k, 'lost');
});

test('every idea a machine leans on exists, and classes teach one each', () => {
  for (const m of MACHINES) for (const i of m.ideas) assert.ok(ideaById(i), i);
  for (const c of Object.keys(LESSONS)) assert.ok(ideaOfClass(c), c);
  for (const i of IDEAS) assert.ok(i.pages.length && i.who && i.title);
});
test('types come up before the first program that shows them', () => {
  for (const m of MACHINES) assert.ok(m.simple || ['compare', 'logic'].some((i) => m.ideas.includes(i)), m.name);
});
