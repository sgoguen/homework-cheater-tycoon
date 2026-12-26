import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEETS } from '../src/sheets.js';
import { checkGenerated, generateInputs } from '../src/check/generate.js';
import { chain, ref, step, num, program } from '../src/lang/ast.js';

for (const sheet of SHEETS) {
  test(`${sheet.id}: the model solution passes 500 generated checks`, () => {
    const r = checkGenerated(sheet, sheet.solution(), { count: 500 });
    assert.equal(r.fail, null);
    assert.equal(r.passed, r.total);
  });
}

test('generation is repeatable and skips the hand-picked inputs', () => {
  const sheet = SHEETS.find((s) => s.id === 'times');
  const a = generateInputs(sheet, 50, 7), b = generateInputs(sheet, 50, 7);
  assert.deepEqual(a, b);
  const hand = new Set(sheet.tests.map(([ins]) => JSON.stringify(ins)));
  assert.ok(a.every((ins) => !hand.has(JSON.stringify(ins))));
});

test('a program that only works on the hand-picked checks gets caught', () => {
  // "Round to 10" by just adding 3 works for 47 → 50, but not in general.
  const sheet = SHEETS.find((s) => s.id === 'round');
  const r = checkGenerated(sheet, program(chain(ref('n'), step('+', num(3)))));
  assert.ok(r.fail, 'expected a counterexample');
  assert.equal(r.fail.result.s, 'bad');
});
