// A player made of code. It plays the real rules (js/engine.js, js/story.js)
// on the real map with no browser, following the goal line like a person would:
// walk there, talk, choose, write the program, go home. It takes milliseconds,
// so a change to the story can be read and checked from start to finish.
import { createGame, fmt } from '../js/engine.js';
import { steps, M, zoneAt } from '../js/world.js';
import { machineById, MACHINES, LESSONS, START_KEYS } from '../js/machines.js';
import { ideaById } from '../js/ideas.js';
import { DAYS } from '../js/story.js';
import { passes } from '../js/panel.js';
import { menuAt } from '../forge/editor/menu.js';
import { newWorkspace, fill, addStep } from '../forge/editor/workspace.js';
import { rng } from '../forge/check/generate.js';

/** The ways of playing worth checking. pick(texts, r) chooses a button. */
const NO = /later|okay, stop|in a second|not yet|one minute|one second|i am, actually|let me think|do your own homework/i;
const prefer = (re) => (c, r) => { const i = c.findIndex((x) => re.test(x.t)); if (i >= 0) return i; const ok = c.map((x, k) => k).filter((k) => !c[k].alt && !NO.test(c[k].t)); return ok.length ? ok[0] : r.int(0, c.length - 1); };
export const STYLES = {
  seller: { about: 'sells every answer', pick: prefer(/^(nope\. )?\$4|^here are the answers|^here’s the list|^nope/i) },
  teacher: { about: 'explains every answer', pick: prefer(/i show you how/i) },
  refuser: { about: 'turns down all homework', pick: prefer(/do your own homework/i) },
  skipper: { about: 'never sits down in class', pick: prefer(/i show you how/i), skips: true },
  peeker: { about: 'presses Show me every time', pick: prefer(/^here are|^nope|^here’s the list/i), peeks: true },
  wanderer: { about: 'presses buttons at random', pick: (c, r) => r.int(0, c.length - 1) },
};

const words = (t) => String(t).replace(/<[^>]*>/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Build a program using only what the editor's menus offer. Throws where a player would get stuck. */
export function buildFromMenus(sheet, target = sheet.solution().main) {
  const w = newWorkspace({ ...sheet, start: null, startCursor: null });
  let presses = 0;
  const stuck = (what) => { throw new Error(`${sheet.id}: the editor never offers ${what}`); };
  const chain = (id, want) => {
    w.cur = { c: id, at: 0 };
    const m = menuAt(sheet, w.prog, w.cur), h = want.head;
    const offered = h.k === 'var' ? [...m.inputs, ...m.compare].some((x) => x.v === h.v) : h.k === 'num' ? m.numbers : h.k === 'str' ? m.words && m.words.includes(h.v) : false;
    if (!offered) stuck(`${h.v} at the start of a box`);
    fill(w, h); presses++;
    want.steps.forEach((s, i) => {
      w.cur = { c: id, at: i + 1 };
      const key = menuAt(sheet, w.prog, w.cur).groups?.flatMap((g) => g.keys).find((k) => k.op === s.op && (!s.t || k.t === s.t));
      if (!key) stuck(`${s.op} after ${h.v}`);
      addStep(w, s.op, s.t); presses++;
      const at = chainsById(w.prog, id).steps[i];
      if (s.arg) chain(at.arg.id, s.arg);
      if (s.br) s.br.forEach((b, j) => chain(at.br[j].id, b));
    });
  };
  chain(w.prog.main.id, target);
  return { prog: w.prog, presses };
}
function chainsById(prog, id) {
  let found = null;
  const go = (c) => { if (c.id === id) found = c; c.steps.forEach((s) => { if (s.arg) go(s.arg); if (s.br) s.br.forEach(go); }); };
  go(prog.main);
  return found;
}

/**
 * Play the whole story. Returns { days, problems, transcript, coins, signed, duel }.
 * Each problem is one sentence about something a player would trip over.
 */
export function play(styleName, seed = 1, { maxTurns = 400 } = {}) {
  const style = STYLES[styleName], r = rng(seed), out = [], problems = new Set(), days = [], asked = new Map();
  let over = false, day = null, streak = 0, turns = 0;
  const line = (t = '') => out.push(t), bad = (t) => problems.add(t);
  const did = () => { streak = 0; }; // the player did something other than read
  const read = (t, where) => {
    const n = words(t); day.words += n; streak += n;
    day.longest = Math.max(day.longest, streak);
    if (n > 48) bad(`${n} words in one box: “${String(t).slice(0, 60)}…” (${where})`);
    if (streak > 190) bad(`${streak} words in a row with nothing to do, by ${where}`);
  };
  const newDay = () => {
    day = { name: DAYS[g.S.day].name, words: 0, steps: 0, code: 0, asks: 0, longest: 0, goals: [] };
    days.push(day); streak = 0;
    line(''); line(`══ ${day.name.toUpperCase()} ══  ${DAYS[g.S.day].small}`);
  };

  const ui = {
    scene(lines, choices) {
      lines.forEach(([who, t]) => { if (!t || /undefined|NaN|\[object/.test(t) || !who || who === 'undefined') bad(`Broken line from ${who}: ${t}`); line(`  ${who}: ${t}`); read(t, who); });
      const cs = choices && choices.length ? choices : [{ t: 'Okay' }];
      if (cs.length > 1) { day.asks++; did(); }
      // Asked the same thing again? Then that answer was wrong, so try the next one.
      const key = cs.map((x) => x.t).join('|'), n = asked.get(key) || 0;
      asked.set(key, n + 1);
      let c = cs[style.pick(cs, r)];
      const real = cs.filter((x) => !x.alt);
      if (styleName !== 'wanderer' && n && real.length > 1) c = real[n % real.length];
      if (cs.length > 1 || c.t !== 'Okay') line(`     [${cs.map((x) => (x === c ? `*${x.t}*` : x.t)).join('] [')}]`);
      if (c.f) c.f();
    },
    fade(big, small, then) { line(`  ~ ${big}. ${small} ~`); then(); },
    toast(t) { line(`     (${t})`); },
    hud() {},
    explain(id, then) {
      const i = ideaById(id);
      line(`  ▤ Tablet: “${i.title}”`);
      i.pages.forEach((p, n) => { line(`     ${n + 1}. ${p.text.replace(/<[^>]*>/g, '')}`); read(p.text, i.title); if (p.demo) did(); });
      g.S.ideas[id] = 'seen';
      if (then) then();
    },
    code(id) {
      const m = machineById(id), S = g.S;
      did(); read(m.prompt, m.name); if (m.note) read(m.note, m.name);
      line(`  ⌨ ${m.name}: ${m.prompt}`);
      const gone = g.missing(m);
      if (gone.length) { line(`     locked. ${g.lockNote(id)}`); if (/undefined/.test(g.lockNote(id))) bad(`Broken lock note for ${id}`); return g.closed(); }
      if (style.peeks) { S.ws[id].shown = true; S.ws[id].prog = m.solution(); } else {
        const built = buildFromMenus({ ...m, tools: m.tools.filter((k) => S.keys.includes(k)) });
        S.ws[id].prog = built.prog; day.code += built.presses;
      }
      if (!passes(m, S.ws[id].prog)) bad(`${id}: the finished program doesn’t pass its own checks`);
      if (!day.goals.includes(id)) day.goals.push(id);
      if (!S.fixed[id]) { line(`     ✓ ${g.passed(id)}`); g.closed(); }
      did();
    },
    duel(then) { line('  ▶ Light Bikes, against Grimsby'); did(); then(r.pick(['won', 'lost', 'tie'])); },
    evening() { line(`  ☾ ${fmt(g.S.t)}, ${g.S.coins}¢, names: ${g.S.story.signed.join(', ') || 'none'}`); day.end = fmt(g.S.t); g.nextDay(); },
    morning() { newDay(); },
    ending() { over = true; line('  ★ THE FORM IS SIGNED'); },
  };
  const g = createGame(ui);
  newDay();

  /** Walk to within reach, one clock tick a square. */
  const walk = (ok, what) => {
    const p = steps(g.S.p, ok);
    if (p.n === Infinity) { bad(`Nobody can walk to ${what}`); return false; }
    for (let i = 0; i < p.n; i++) g.tick();
    g.S.p.x = p.x; g.S.p.y = p.y; day.steps += p.n; did();
    return true;
  };
  const near = (q, n = 2) => (x, y) => Math.max(Math.abs(x - q.x), Math.abs(y - q.y)) <= n && zoneAt(x, y).k === zoneAt(q.x, q.y).k;
  const spot = { change: { x: 20, y: 17 }, bikes: { x: 39, y: 4 }, mop: { x: 30, y: 11 }, drone: { x: 28, y: 16 } };
  const beside = (c, zone) => (x, y) => [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, b]) => (M[y + b] || [])[x + a] === c && (!zone || zoneAt(x + a, y + b).k === zone));

  let last = '', same = 0;
  while (!over) {
    if (++turns > maxTurns) { bad(`Still not finished after ${maxTurns} goals. Stuck on “${last}”`); break; }
    const goal = g.goal(), at = goal.at;
    if (goal.id === last) same++; else { same = 0; last = goal.id; day.goals.push(goal.id); line(''); line(`→ ${goal.text}  [${fmt(g.S.t)}]`); line(`  ${goal.why}`); read(goal.text + ' ' + goal.why, 'goal line'); did(); }
    if (same > (styleName === 'wanderer' ? 150 : 6)) { bad(`Going round in circles at “${goal.text}”`); break; }
    if (/undefined/.test(goal.text)) bad(`Broken goal text: ${goal.text}`);
    if (at.job) { g.openJob(at.job); continue; }
    if (at.bus) { if (walk(beside('U'), 'the bus')) g.bus(); continue; }
    if (at.m) { if (walk(near(spot[at.m], 1), at.m)) g.openJob(at.m); continue; }
    if (at.z) {
      if (style.skips) { for (const P of g.today()) if (P.id === at.z) while (!g.S.st[P.id]) g.tick(); continue; }
      if (walk(beside('d', at.z), at.z + ' desks')) g.sit(at.z); continue;
    }
    const n = g.S.npc.find((x) => x.id === at.n);
    if (!n) { bad(`Goal “${goal.text}” points at nobody`); break; }
    if (walk(near(n), at.n)) g.talk(at.n);
  }
  const S = g.S;
  if (over && S.story.signed.length < 5) bad('The club was approved with fewer than five names');
  if (S.coins < 0) bad('Ended up owing money to nobody');
  return { style: styleName, about: style.about, days, problems: [...problems], transcript: out.join('\n'), signed: S.story.signed, coins: S.coins, lent: S.story.lent || 0, S, over };
}

/** Rough minutes for a day: reading, walking, and time spent on programs. */
export const minutes = (d) => Math.round(d.words / 180 + d.steps * .165 / 60 + d.code * 9 / 60);

/** Is every key taught after somebody has asked for something that needs it, and used soon after? */
export function curriculum(run) {
  const order = run.days.flatMap((d) => d.goals), problems = [], jobs = MACHINES.map((m) => m.id);
  const wants = { eggs: 'brock', lab: 'theo', charter: 'ana', drone: 'sam', check: 'quiz' };
  for (const cls of Object.keys(LESSONS)) {
    const at = order.indexOf(cls), uses = MACHINES.filter((m) => m.needs.some((k) => LESSONS[cls].keys.includes(k))), first = order.findIndex((g, i) => i > at && uses.some((m) => m.id === g));
    if (at < 0) { problems.push(`${cls} never comes up`); continue; }
    if (!uses.some((m) => { const w = order.indexOf(wants[m.id]); return w >= 0 && w < at; })) problems.push(`${cls} teaches keys before anyone needs them`);
    if (first < 0) problems.push(`Nothing uses what ${cls} teaches`);
    else if (order.slice(at + 1, first).filter((x) => jobs.includes(x) || LESSONS[x]).length > 1) problems.push(`${cls} is a long way from the first job that uses it`);
  }
  for (const m of MACHINES) for (const k of m.needs) if (!START_KEYS.includes(k) && !Object.values(LESSONS).some((l) => l.keys.includes(k))) problems.push(`${m.id} needs ${k}, which nobody teaches`);
  return problems;
}
