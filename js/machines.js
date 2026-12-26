// The machines at Westbrook Middle. Each one is a Math Forge worksheet (a
// signature, checks, a reference answer and a generator) whose function also
// drives something on the map. game.js calls the player's version for real.
import { chain as C, step as St, choose as Ch, program as P, num as N, ref as V } from '../forge/lang/ast.js';

const CMP = ['=', '≠', '<', '>', '≤', '≥'];
const SIDE = 20;

export const MACHINES = [
  {
    id: 'change', ideas: ['functions'], simple: true, name: 'Juice machine', fn: 'change', bounty: 100, needs: [],
    prompt: 'You put in 100¢ for a 65¢ juice. What comes back?',
    blurb: 'It takes your money and forgets to give change. The change function is empty.',
    fixed: 'The machine gives the right change now.',
    params: [['paid', 'Int'], ['price', 'Int']], ret: 'Int', tools: ['+', '−'],
    tests: [[[100, 65], 35], [[200, 125], 75], [[50, 50], 0]],
    answer: (paid, price) => paid - price,
    gen: (r) => { const price = r.int(5, 40) * 5; return [price + r.int(0, 40) * 5, price]; },
    solution: () => P(C(V('paid'), St('−', V('price')))),
  },
  {
    id: 'mop', ideas: ['types', 'mod'], name: 'Mop bot', fn: 'nextX', bounty: 200, needs: ['mod'],
    prompt: 'The hall is squares 1 to 39. After 39, go in the hatch and come out at 1.',
    blurb: 'It mops one square to the right, over and over, until it hits the end of the hall. Then it just bonks.',
    fixed: 'The mop bot laps the whole hall. Priya won’t walk on a wet floor.',
    params: [['x', 'Int']], ret: 'Int', tools: ['+', '−', '×', '÷', 'mod'],
    tests: [[[1], 2], [[20], 21], [[38], 39], [[39], 1]],
    answer: (x) => (x % 39) + 1,
    gen: (r) => [r.int(1, 39)],
    start: () => P(C(V('x'), St('+', N(1)))),
    startCursor: (p) => ({ c: p.main.id, at: 2 }),
    solution: () => P(C(V('x'), St('mod', N(39)), St('+', N(1)))),
  },
  {
    id: 'drone', ideas: ['types', 'compare', 'choose'], name: 'Gym drone', fn: 'follow', bounty: 300, needs: ['<', 'choose'],
    prompt: 'Move one square closer to the goal. If you’re there, stay put.',
    blurb: 'It should chase the ball, one square at a time. It uses the same function twice: once for across, once for down.',
    fixed: 'The drone can chase anything now, so it’s chasing you.',
    params: [['me', 'Int'], ['goal', 'Int']], ret: 'Int', tools: ['+', '−', ...CMP, 'choose'],
    tests: [[[3, 8], 4], [[8, 3], 7], [[7, 8], 8], [[5, 5], 5]],
    answer: (me, goal) => me + Math.sign(goal - me),
    gen: (r) => [r.int(0, 40), r.int(0, 40)],
    solution: () => P(C(V('me'), St('<', V('goal')), Ch('Int',
      C(V('me'), St('+', N(1))),
      C(V('me'), St('>', V('goal')), Ch('Int', C(V('me'), St('−', N(1))), V('me')))))),
  },
  {
    id: 'bikes', ideas: ['types', 'state', 'logic'], name: 'Light Bikes', fn: 'crashed', bounty: 500, needs: ['<', 'or'],
    prompt: 'A bike is at (x, y). Did it leave the screen or hit a trail?',
    blurb: 'A game from 1985 on the library’s oldest computer. Somebody erased the crash rule, so nobody can lose.',
    fixed: 'Light Bikes has its crash rule back. The computer is all yours.',
    params: [['x', 'Int'], ['y', 'Int'], ['size', 'Int'], ['cell', 'Int']], ret: 'Bool',
    tools: [...CMP, 'and', 'or', 'not', '+', '−'],
    note: 'The screen is the whole state of the game. Squares go from 0 to size − 1. cell is the colour already on that square: 0 means empty.',
    tests: [[[5, 5, 20, 0], false], [[5, 5, 20, 2], true], [[-1, 5, 20, 0], true], [[20, 5, 20, 0], true], [[5, 20, 20, 0], true]],
    answer: (x, y, size, cell) => cell !== 0 || x < 0 || y < 0 || x >= size || y >= size,
    gen: (r) => {
      const size = r.pick([12, 16, SIDE, 24]), x = r.int(-1, size), y = r.int(-1, size);
      const inside = x >= 0 && y >= 0 && x < size && y < size;
      return [x, y, size, inside ? r.pick([0, 0, 0, 1, 2]) : 0];
    },
    solution: () => P(C(V('cell'), St('≠', N(0)),
      St('or', C(V('x'), St('<', N(0)))), St('or', C(V('y'), St('<', N(0)))),
      St('or', C(V('x'), St('≥', V('size')))), St('or', C(V('y'), St('≥', V('size')))))),
  },
];
export const machineById = (id) => MACHINES.find((m) => m.id === id);

export const START_KEYS = ['+', '−'];

/** What each class teaches: keys for the toolbox, after one quick question. */
export const LESSONS = {
  math: {
    keys: ['×', '÷', 'mod'], label: '×, ÷ and mod',
    ask: 'mod is what’s left over after dividing. So what is 17 mod 5?',
    options: ['2', '3', '12'], right: 0, why: '5 goes into 17 three times. That uses up 15, and 2 is left over.',
  },
  english: {
    keys: ['choose'], label: 'choose',
    ask: '“If it’s raining, then take a coat, else take a hat.” It isn’t raining. What do you take?',
    options: ['A coat', 'A hat', 'Both'], right: 1, why: 'The “if” part is false, so you skip “then” and do what “else” says.',
  },
  science: {
    keys: ['=', '≠', '<', '>', '≤', '≥'], label: 'the compare keys',
    ask: 'The water is exactly 40 degrees. Which one is true?',
    options: ['40 < 40', '40 ≥ 40', '40 ≠ 40'], right: 1, why: '≥ means bigger or the same, and 40 is the same as 40.',
  },
  history: {
    keys: ['and', 'or', 'not'], label: 'and, or and not',
    ask: 'A town let you vote if you owned land or paid a tax. Ann owns no land but paid the tax. Can she vote?',
    options: ['Yes', 'No'], right: 0, why: 'With “or”, one true side is enough.',
  },
};
/** The class that teaches a key, or undefined for the ones you start with. */
export const teacherOf = (key) => Object.keys(LESSONS).find((c) => LESSONS[c].keys.includes(key));
