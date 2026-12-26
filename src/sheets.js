// The worksheets. Each one is a function signature, hand-picked checks,
// a reference `answer` and an input generator `gen` for the generated checks,
// plus a model solution behind "Show me".
import { chain as C, step as St, choose as Ch, rec as Rc, letLine as L, program as P,
  hole as H, num as N, ref as V, field as F, str as S } from './lang/ast.js';
import { fraction as fr, simplify } from './lang/values.js';

const MATH = ['+', '−', '×', '÷'];
const CMP = ['=', '≠', '<', '>', '≤', '≥'];
const randFrac = (r) => fr(r.int(1, 9), r.int(1, 12));

export const SHEETS = [
  {
    id: 'times', tab: '7 × 8', fn: 'times', prompt: '7 × 8 = ____',
    params: [['a', 'Int'], ['b', 'Int']], ret: 'Int', tools: MATH,
    tests: [[[7, 8], 56], [[6, 9], 54], [[12, 12], 144], [[9, 0], 0]],
    answer: (a, b) => a * b,
    gen: (r) => [r.int(0, 12), r.int(0, 12)],
    solution: () => P(C(V('a'), St('×', V('b')))),
  },
  {
    id: 'perim', tab: 'Perimeter', fn: 'perimeter',
    prompt: 'A garden is 5 m long and 3 m wide. How far is it around the edge?',
    params: [['length', 'Int'], ['width', 'Int']], ret: 'Int', tools: MATH,
    tests: [[[5, 3], 16], [[10, 4], 28], [[7, 7], 28], [[1, 9], 20]],
    answer: (l, w) => 2 * (l + w),
    gen: (r) => [r.int(1, 50), r.int(1, 50)],
    solution: () => P(C(V('length'), St('+', V('width')), St('×', N(2)))),
  },
  {
    id: 'round', tab: 'Round to 10', fn: 'roundToTen', prompt: 'Round 47 to the nearest ten.',
    params: [['n', 'Int']], ret: 'Int', tools: [...MATH, 'mod', ...CMP, 'choose'],
    tests: [[[47], 50], [[32], 30], [[85], 90], [[100], 100], [[4], 0]],
    answer: (n) => (n % 10 >= 5 ? n - (n % 10) + 10 : n - (n % 10)),
    gen: (r) => [r.int(0, 999)],
    // Starts half built, to show what a let and a choose look like.
    start: () => P(
      C(V('ones'), St('≥', N(5)), Ch('Int', C(V('n'), St('−', V('ones'))), H())),
      L('ones', C(V('n'), St('mod', N(10))))),
    startCursor: (p) => ({ c: p.main.steps[1].br[0].id, at: 2 }),
    solution: () => P(
      C(V('ones'), St('≥', N(5)), Ch('Int',
        C(V('n'), St('−', V('ones')), St('+', N(10))),
        C(V('n'), St('−', V('ones'))))),
      L('ones', C(V('n'), St('mod', N(10))))),
  },
  {
    id: 'evenodd', tab: 'Even or odd', fn: 'evenOrOdd', prompt: 'Is 14 even or odd?',
    params: [['n', 'Int']], ret: 'Text', words: ['even', 'odd'],
    tools: [...MATH, 'mod', ...CMP, 'and', 'or', 'not', 'bool', 'choose'],
    tests: [[[14], 'even'], [[7], 'odd'], [[0], 'even'], [[21], 'odd']],
    answer: (n) => (n % 2 === 0 ? 'even' : 'odd'),
    gen: (r) => [r.int(0, 999)],
    solution: () => P(C(V('n'), St('mod', N(2)), St('=', N(0)), Ch('Text', S('even'), S('odd')))),
  },
  {
    id: 'addfrac', tab: 'Add fractions', fn: 'addFractions', prompt: '1/2 + 1/3 = ____',
    params: [['a', 'Fraction'], ['b', 'Fraction']], ret: 'Fraction', tools: [...MATH, 'rec', 'simplify'],
    tests: [
      [[fr(1, 2), fr(1, 3)], fr(5, 6)], [[fr(1, 4), fr(1, 4)], fr(1, 2)],
      [[fr(2, 3), fr(1, 6)], fr(5, 6)], [[fr(3, 5), fr(2, 5)], fr(1, 1)]],
    answer: (a, b) => simplify(fr(a.top * b.bottom + b.top * a.bottom, a.bottom * b.bottom)),
    gen: (r) => [randFrac(r), randFrac(r)],
    solution: () => P(C(Rc(
      C(F('a', 'top'), St('×', F('b', 'bottom')), St('+', C(F('b', 'top'), St('×', F('a', 'bottom'))))),
      C(F('a', 'bottom'), St('×', F('b', 'bottom')))), St('simplify'))),
  },
  {
    id: 'lowest', tab: 'Lowest terms', fn: 'lowestTerms', prompt: 'Write 6/8 in lowest terms.',
    params: [['f', 'Fraction']], ret: 'Fraction', tools: [...MATH, 'mod', 'rec', 'gcd'],
    tests: [[[fr(6, 8)], fr(3, 4)], [[fr(10, 15)], fr(2, 3)], [[fr(7, 9)], fr(7, 9)], [[fr(12, 4)], fr(3, 1)]],
    answer: (f) => simplify(f),
    gen: (r) => [fr(r.int(1, 60), r.int(1, 60))],
    solution: () => P(
      C(Rc(C(F('f', 'top'), St('÷', V('g'))), C(F('f', 'bottom'), St('÷', V('g'))))),
      L('g', C(F('f', 'top'), St('gcd', F('f', 'bottom'))))),
  },
];

export const sheetById = (id) => SHEETS.find((s) => s.id === id);
