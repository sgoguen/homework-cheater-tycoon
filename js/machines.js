// Every program the player writes. Each one is a Math Forge worksheet (a
// signature, checks, a reference answer and a generator). Some drive something
// on the map; the ones with `hw` fill in somebody's homework instead, twenty
// problems at a time. Who asks for them, and why, is in story.js.
import { chain as C, step as St, choose as Ch, program as P, num as N, ref as V, str as T } from '../forge/lang/ast.js';

const CMP = ['=', '≠', '<', '>', '≤', '≥'];
const SIDE = 20;

export const MACHINES = [
  {
    id: 'change', ideas: ['names'], simple: true, name: 'Juice machine', from: 'Milo', fn: 'change', bounty: 100, needs: [],
    prompt: 'Milo put in 100¢ for a 65¢ juice. What should come back?',
    blurb: 'JUICE 65¢. EXACT CHANGE NOT NEEDED. Then, in marker: LIES.',
    params: [['paid', 'Int'], ['price', 'Int']], ret: 'Int', tools: ['+', '−'],
    tests: [[[100, 65], 35], [[200, 125], 75], [[50, 50], 0]],
    answer: (paid, price) => paid - price,
    gen: (r) => { const price = r.int(5, 40) * 5; return [price + r.int(0, 40) * 5, price]; },
    solution: () => P(C(V('paid'), St('−', V('price')))),
  },
  {
    id: 'eggs', hw: 'Page 112', ideas: ['mod'], simple: true, name: 'Page 112', from: 'Brock', fn: 'left', needs: ['mod'], nums: [12, 1],
    prompt: 'Fill as many cartons as you can. How many eggs are left over?',
    params: [['eggs', 'Int'], ['size', 'Int']], ret: 'Int', tools: ['+', '−', '×', '÷', 'mod'],
    tests: [[[29, 12], 5], [[36, 12], 0], [[7, 12], 7], [[50, 6], 2]],
    row: ([eggs, size]) => `${eggs} eggs, ${size} to a carton`,
    answer: (eggs, size) => eggs % size,
    gen: (r) => [r.int(5, 99), r.pick([6, 10, 12, 18])],
    solution: () => P(C(V('eggs'), St('mod', V('size')))),
  },
  {
    id: 'mop', ideas: ['mod'], simple: true, name: 'Mop bot', from: 'Prof. Erdős', fn: 'nextX', bounty: 200, needs: ['mod'], nums: [39, 1, 0],
    prompt: 'The hall is squares 1 to 39, with a hatch at each end. After 39 comes 1.',
    blurb: 'It mops square 39, then tries for square 40. There is no square 40. That’s a wall.',
    fixed: 'It goes in the hatch at one end and comes out at the other.',
    params: [['x', 'Int']], ret: 'Int', tools: ['+', '−', '×', '÷', 'mod'],
    tests: [[[1], 2], [[20], 21], [[38], 39], [[39], 1]],
    answer: (x) => (x % 39) + 1,
    gen: (r) => [r.int(1, 39)],
    start: () => P(C(V('x'), St('+', N(1)))),
    startCursor: (p) => ({ c: p.main.id, at: 2 }),
    solution: () => P(C(V('x'), St('mod', N(39)), St('+', N(1)))),
  },
  {
    id: 'lab', hw: 'Ice, water, steam', ideas: ['compare', 'choose'], name: 'Lab sheet', from: 'Theo', fn: 'state', needs: ['≤', 'choose'], nums: [0, 100],
    prompt: '0 or colder is ice. 100 or hotter is steam. Anything between is water.',
    note: 'This one answers with Text, which is just words in quotes.',
    params: [['temp', 'Int']], ret: 'Text', tools: [...CMP, 'choose'], words: ['ice', 'water', 'steam'],
    tests: [[[-5], 'ice'], [[20], 'water'], [[130], 'steam'], [[0], 'ice'], [[100], 'steam']],
    row: ([temp]) => `${temp}°`,
    answer: (t) => (t <= 0 ? 'ice' : t >= 100 ? 'steam' : 'water'),
    gen: (r) => [r.pick([r.int(-30, 0), r.int(1, 99), r.int(100, 140), r.int(-2, 2), r.int(98, 102)])],
    solution: () => P(C(V('temp'), St('≤', N(0)), Ch('Text', C(T('ice')),
      C(V('temp'), St('≥', N(100)), Ch('Text', C(T('steam')), C(T('water'))))))),
  },
  {
    id: 'drone', ideas: ['compare', 'choose'], name: 'Gym drone', from: 'Sam', fn: 'follow', bounty: 300, needs: ['<', 'choose'],
    prompt: 'Move one square closer to the goal. If you’re already there, stay put.',
    blurb: 'It’s supposed to fetch the ball. It hovers near the ball. It has never fetched the ball.',
    fixed: 'It fetches. It has also decided it likes you.',
    note: 'The drone asks this twice for every move: once for across, once for down.',
    params: [['me', 'Int'], ['goal', 'Int']], ret: 'Int', tools: ['+', '−', ...CMP, 'choose'],
    tests: [[[3, 8], 4], [[8, 3], 7], [[7, 8], 8], [[5, 5], 5]],
    answer: (me, goal) => me + Math.sign(goal - me),
    gen: (r) => [r.int(0, 40), r.int(0, 40)],
    solution: () => P(C(V('me'), St('<', V('goal')), Ch('Int',
      C(V('me'), St('+', N(1))),
      C(V('me'), St('>', V('goal')), Ch('Int', C(V('me'), St('−', N(1))), V('me')))))),
  },
  {
    id: 'check', hw: 'Retake practice', ideas: ['mod', 'compare'], name: 'The checker', from: 'Ms. Ortiz', fn: 'right', bounty: 300, needs: ['mod', '='], nums: [12, 0],
    prompt: 'A student wrote an answer. Is it right? Say true or false, and nothing else.',
    params: [['eggs', 'Int'], ['size', 'Int'], ['answer', 'Int']], ret: 'Bool', tools: ['+', '−', '×', '÷', 'mod', ...CMP],
    tests: [[[29, 12, 5], true], [[29, 12, 2], false], [[36, 12, 0], true], [[36, 12, 12], false]],
    row: ([eggs, size, a]) => `${eggs} eggs, ${size} to a carton. They wrote ${a}`,
    answer: (eggs, size, a) => eggs % size === a,
    gen: (r) => { const n = r.int(5, 99), s = r.pick([6, 10, 12, 18]), a = n % s; return [n, s, r.pick([a, a, a + 1, Math.floor(n / s), a + s, s - a])]; },
    solution: () => P(C(V('eggs'), St('mod', V('size')), St('=', V('answer')))),
  },
  {
    id: 'charter', hw: 'Who could vote in 1790?', ideas: ['logic'], name: 'Town charter', from: 'Ana', fn: 'canVote', needs: ['≥', 'or', 'and'], nums: [21],
    prompt: '“Any person who owns land or pays the tax may vote, so long as they are 21.”',
    params: [['age', 'Int'], ['land', 'Bool'], ['tax', 'Bool']], ret: 'Bool', tools: [...CMP, 'and', 'or', 'not'],
    tests: [[[30, true, false], true], [[30, false, true], true], [[30, false, false], false], [[10, true, false], false], [[21, false, true], true]],
    row: ([age, land, tax]) => `Age ${age}, ${land && tax ? 'land and tax' : land ? 'owns land' : tax ? 'pays the tax' : 'no land, no tax'}`,
    answer: (age, land, tax) => (land || tax) && age >= 21,
    gen: (r) => [r.pick([r.int(8, 80), r.int(19, 23)]), r.pick([true, false]), r.pick([true, false])],
    solution: () => P(C(V('land'), St('or', V('tax')), St('and', C(V('age'), St('≥', N(21)))))),
  },
  {
    id: 'bikes', ideas: ['state', 'logic'], name: 'Light Bikes', from: 'Dex', fn: 'crashed', bounty: 500, needs: ['<', 'or'], nums: [0, 1],
    prompt: 'A bike just moved to (x, y). Did it leave the screen, or hit a trail?',
    blurb: 'A yellow note says REMOVAL, FRI 2:00. Behind it, two bikes are driving straight through each other.',
    fixed: 'HIGH SCORE 4,210 H.G. 1987. For now.',
    params: [['x', 'Int'], ['y', 'Int'], ['size', 'Int'], ['cell', 'Int']], ret: 'Bool',
    tools: [...CMP, 'and', 'or', 'not', '+', '−'],
    note: 'Squares go from 0 to size − 1. cell is the colour already on that square, and 0 means empty.',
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
    ask: 'No tablet for this one. 30 eggs, and the cartons hold 12. How many are left over?',
    options: ['2', '18', '6'], right: 2, why: 'Two cartons use up 24. That leaves 6, and 6 won’t fill a carton.',
  },
  science: {
    keys: CMP, label: 'the compare keys',
    ask: 'A sample is frozen at 0 or colder. This one reads exactly 0. Which question says yes to it?',
    options: ['temp < 0', 'temp ≤ 0', 'temp ≠ 0'], right: 1, why: '0 isn’t less than 0. The line under ≤ means “or the same”.',
  },
  english: {
    keys: ['choose'], label: 'choose',
    ask: 'Under 13 pays $8. If not, 65 and over pays $9. If not, it’s $12. Your grandmother is 70. What does she pay?',
    options: ['$8', '$9', '$12'], right: 1, why: 'She isn’t under 13, so you go to the else. In there, she is 65 or over, so it’s $9.',
  },
  history: {
    keys: ['and', 'or', 'not'], label: 'and, or and not',
    ask: 'Ruth is 10 and owns a farm. You need land or the tax, and then you also need to be 21. Can she vote?',
    options: ['Yes', 'No'], right: 1, why: 'The farm gets her past the first part. Being 10 stops her at the second.',
  },
};
/** The class that teaches a key, or undefined for the ones you start with. */
export const teacherOf = (key) => Object.keys(LESSONS).find((c) => LESSONS[c].keys.includes(key));
