// The operators a step can use. Every step takes the value flowing in from
// the left (`in`), optionally one argument chain (`arg`), and produces `out`.
import { gcd, simplify } from './values.js';

export class RunError extends Error {
  constructor(message) { super(message); this.kid = message; }
}

const nonZero = (y) => {
  if (y === 0) throw new RunError('can’t divide by 0');
  return y;
};

const intOp = (group, out, f) => ({ group, in: 'Int', arg: 'Int', out, f });

export const OPS = {
  '+': intOp('math', 'Int', (x, y) => x + y),
  '−': intOp('math', 'Int', (x, y) => x - y),
  '×': intOp('math', 'Int', (x, y) => x * y),
  '÷': intOp('math', 'Int', (x, y) => Math.trunc(x / nonZero(y))),
  'mod': intOp('math', 'Int', (x, y) => ((x % nonZero(y)) + y) % y),
  '=': intOp('cmp', 'Bool', (x, y) => x === y),
  '≠': intOp('cmp', 'Bool', (x, y) => x !== y),
  '<': intOp('cmp', 'Bool', (x, y) => x < y),
  '>': intOp('cmp', 'Bool', (x, y) => x > y),
  '≤': intOp('cmp', 'Bool', (x, y) => x <= y),
  '≥': intOp('cmp', 'Bool', (x, y) => x >= y),
  'gcd': intOp('frac', 'Int', gcd),
  'and': { group: 'logic', in: 'Bool', arg: 'Bool', out: 'Bool', f: (x, y) => x && y },
  'or': { group: 'logic', in: 'Bool', arg: 'Bool', out: 'Bool', f: (x, y) => x || y },
  'not': { group: 'logic', in: 'Bool', out: 'Bool', f: (x) => !x },
  // choose's output type is stored on the step itself (step.t).
  'choose': { group: 'choose', in: 'Bool' },
  'simplify': { group: 'frac', in: 'Fraction', out: 'Fraction', f: simplify },
};

export const GROUPS = [
  ['math', 'Math'],
  ['cmp', 'Compare'],
  ['logic', 'Logic'],
  ['choose', 'Choose'],
  ['frac', 'Fractions'],
];

/** [short name, explanation, example] for each operator. */
export const OP_HELP = {
  '+': ['add', 'Adds a number on.', '5 + 3 → 8'],
  '−': ['take away', 'Takes a number away.', '9 − 4 → 5'],
  '×': ['times', 'Multiplies by a number.', '6 × 7 → 42'],
  '÷': ['divide', 'Splits into equal groups and drops what’s left over.', '17 ÷ 5 → 3'],
  'mod': ['left over', 'What’s left over after dividing.', '17 mod 5 → 2'],
  '=': ['same as', 'Are the two numbers the same?', '4 = 4 → true'],
  '≠': ['not same', 'Are the two numbers different?', '4 ≠ 4 → false'],
  '<': ['less than', 'Is it smaller?', '3 < 8 → true'],
  '>': ['more than', 'Is it bigger?', '3 > 8 → false'],
  '≤': ['at most', 'Is it smaller or the same?', '5 ≤ 5 → true'],
  '≥': ['at least', 'Is it bigger or the same?', '7 ≥ 5 → true'],
  'and': ['and', 'True only when both are true.', 'true and false → false'],
  'or': ['or', 'True when either one is true.', 'true or false → true'],
  'not': ['flip', 'Turns true into false, and false into true.', 'true not → false'],
  'choose': ['choose', 'Picks an answer: the then line when it’s true, the else line when it’s false.', 'true choose then 1 else 2 → 1'],
  'gcd': ['shared', 'The biggest number that divides both.', '12 gcd 8 → 4'],
  'simplify': ['simplify', 'Puts a fraction in lowest terms.', '6/8 simplify → 3/4'],
};

export const RESERVED = new Set([
  'let', 'then', 'else', 'choose', 'mod', 'and', 'or', 'not',
  'true', 'false', 'gcd', 'simplify', 'top', 'bottom',
]);

/** Output type of a step, given the step. */
export const stepOut = (step) => (step.op === 'choose' ? step.t : OPS[step.op].out);
