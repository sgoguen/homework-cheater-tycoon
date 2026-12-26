// Generated checks: run a program against many random inputs and compare
// with the sheet's reference answer. This is the "test your idea against
// lots of situations" half of the game: the hand-picked checks teach, the
// generated ones catch the case you didn't think of.
import { grade } from '../lang/eval.js';
import { format } from '../lang/values.js';

/** Small seeded PRNG (mulberry32) so a run is repeatable. */
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (xs) => xs[Math.floor(next() * xs.length)];
  return next;
}

/** Up to `count` distinct input lists from the sheet's generator. */
export function generateInputs(sheet, count = 200, seed = 1) {
  const r = rng(seed), seen = new Set(), out = [];
  for (const [ins] of sheet.tests) seen.add(JSON.stringify(ins));
  for (let tries = 0; out.length < count && tries < count * 20; tries++) {
    const ins = sheet.gen(r), key = JSON.stringify(ins);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(ins);
  }
  return out;
}

/**
 * Check a program on generated inputs.
 * Returns { total, passed, waiting, fail } where fail is the first
 * counterexample { inputs, expected, result } or null.
 */
export function checkGenerated(sheet, prog, { count = 200, seed = 1 } = {}) {
  if (!sheet.gen || !sheet.answer) return null;
  const inputs = generateInputs(sheet, count, seed);
  let passed = 0, waiting = 0, fail = null;
  for (const ins of inputs) {
    const expected = sheet.answer(...ins);
    const result = grade(sheet, prog, ins, expected);
    if (result.s === 'ok') passed++;
    else if (result.s === 'wait') waiting++;
    else if (!fail) fail = { inputs: ins, expected, result };
  }
  return { total: inputs.length, passed, waiting, fail };
}

export const describeInputs = (sheet, ins) =>
  sheet.params.map(([p], i) => `${p} = ${format(ins[i])}`).join(', ');
