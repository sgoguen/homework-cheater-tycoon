import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEETS } from '../src/sheets.js';
import { gradeAll, run } from '../src/lang/eval.js';
import { chain, hole, ref, num, step, program } from '../src/lang/ast.js';

for (const sheet of SHEETS) {
  test(`${sheet.id}: the model solution passes the hand-picked checks`, () => {
    const results = gradeAll(sheet, sheet.solution());
    assert.deepEqual(results.map((r) => r.s), sheet.tests.map(() => 'ok'));
  });
  test(`${sheet.id}: the reference answer agrees with the hand-picked checks`, () => {
    for (const [ins, exp] of sheet.tests) assert.deepEqual(sheet.answer(...ins), exp);
  });
}

const times = SHEETS.find((s) => s.id === 'times');

test('a hole means "not finished", not an error', () => {
  const prog = program(chain(ref('a'), step('×', hole())));
  assert.deepEqual(run(times, prog, [2, 3]), { hole: true });
});

test('dividing by zero is a kid-readable error', () => {
  const prog = program(chain(ref('a'), step('÷', num(0))));
  assert.deepEqual(run(times, prog, [2, 3]), { error: 'can’t divide by 0' });
});

test('steps run strictly left to right (no precedence)', () => {
  const prog = program(chain(num(2), step('+', num(3)), step('×', num(4))));
  assert.equal(run(times, prog, [0, 0]).value, 20);
});

test('fractions that are right but not simplified grade as near', () => {
  const add = SHEETS.find((s) => s.id === 'addfrac');
  const prog = add.solution();
  prog.main.steps = []; // drop the simplify step
  const results = gradeAll(add, prog);
  assert.equal(results[1].s, 'near'); // 1/4 + 1/4 = 8/16
});
