// The rules of the week, with nothing on screen: the clock, classes, jobs,
// money and the club form. game.js puts it on the map; scripts/play.js plays
// the same thing without a browser. So nothing here may touch the DOM.
import { MACHINES, machineById, START_KEYS, LESSONS, teacherOf } from './machines.js';
import { ideaById, ideaOfClass } from './ideas.js';
import { NPCS, DEF, zoneAt } from './world.js';
import { newWorkspace } from '../forge/editor/workspace.js';
import { createStory, currentGoal, freshStory, jobOpen, DAYS, LAST_DAY, CLASS_TALK, classById, lessonDay, QUIZ, quizVerdict, LUNCH, FEE, money } from './story.js';

export const STEP = 10, BELL = 14 * 3600, START = 7 * 3600 + 45 * 60, TRUCK = BELL - 5 * 60;
export const fmt = (t) => { const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'); };
export const fmtS = (t) => fmt(t).replace(/ (AM|PM)/, '');

/** Everything that starts over each morning. */
const morning = () => ({
  juice: 0, mop: { x: 30, stuck: 0, wet: [] }, drone: { x: 28, y: 16, gx: 35, gy: 14 }, t: START, p: { x: 21, y: 24, d: 3 }, st: {}, caught: 0, tray: false, flags: {},
  turn: 0, mcd: 0, npc: NPCS.map((n) => ({ id: n.id, x: n.x, y: n.y, d: 0 })),
});
export const freshState = () => ({
  keys: [...START_KEYS], coins: 0, ws: Object.fromEntries(MACHINES.map((m) => [m.id, newWorkspace(m)])), fixed: {}, met: {}, ideas: {}, day: 1, moves: 0, story: freshStory(), ...morning(),
});
export const validState = (d) => !!d && typeof d.t === 'number' && !!d.p && Array.isArray(d.npc) && d.npc.length === NPCS.length && d.npc.every((n) => DEF[n.id]) && Array.isArray(d.keys) && !!d.mop && !!d.drone &&
  !!d.story && Array.isArray(d.story.signed) && MACHINES.every((m) => d.ws && d.ws[m.id] && d.ws[m.id].prog);

/**
 * ui: scene(lines, choices)   lines are [who, text]; choices are { t, f?, alt? }
 *     fade(big, small, then)  toast(text, 'good' | 'bad')  hud()
 *     code(id)                open the editor
 *     explain(idea, then)     show an idea on the tablet
 *     duel(then)              one round of Light Bikes; then('won' | 'lost' | 'tie')
 *     evening()  ending()     the end-of-day and end-of-story cards
 *     morning()               a new day has been set up
 */
export function createGame(ui) {
  const S = freshState();
  const today = () => DAYS[S.day].classes;
  const done = (P) => S.st[P.id] === 'there' || S.st[P.id] === 'late';
  const inSession = () => today().find((P) => S.t >= P.s && S.t < P.e && !done(P));
  const nextClass = () => today().find((P) => !S.st[P.id] && S.t < P.e);
  const missing = (m) => m.needs.filter((k) => !S.keys.includes(k));
  const say = (who, text, choices) => ui.scene([[who, text]], choices);

  /* ---------- the clock ---------- */
  function tick() {
    S.t += S.juice > 0 ? STEP / 2 : STEP;
    if (S.juice > 0 && --S.juice === 0) ui.toast('The juice wears off.');
    if (S.day === LAST_DAY && !S.story.over) S.t = Math.min(S.t, TRUCK); // Gary can wait
    S.turn++;
    check();
  }
  function check() {
    for (const P of today()) {
      if (S.st[P.id]) continue;
      if (!S.flags['w' + P.id] && S.t >= P.s - 180 && S.t < P.s && zoneAt(S.p.x, S.p.y).k !== P.zone) { S.flags['w' + P.id] = 1; ui.toast(`${P.name} starts in 3 minutes. ${P.room}.`, 'bad'); }
      if (S.t >= P.e) { S.st[P.id] = 'absent'; ui.toast(`You missed ${P.name}. ${P.who} can catch you up.`, 'bad'); }
    }
  }

  /* ---------- classes ---------- */
  function sit(zone) {
    const P = today().find((c) => c.zone === zone);
    if (!P || done(P)) return ui.toast(P ? `You’ve already had ${P.name} today.` : 'An empty desk. Somebody has drawn a very good horse on it.');
    if (S.st[P.id] === 'absent' || S.t >= P.e) return say('Your desk', `${P.name} is over. ${P.who} is still here, though.`);
    if (S.t < P.s) return say('Your desk', `${P.name} starts at ${fmtS(P.s)}.`, [{ t: 'Sit down and wait', f: () => attend(P) }, { t: 'Not yet', alt: 1 }]);
    return attend(P);
  }
  function attend(P) {
    S.st[P.id] = S.t - P.s > 60 ? 'late' : 'there';
    S.t = Math.max(S.t, P.s + 60);
    const finish = () => { S.t = Math.max(S.t, P.e); check(); ui.hud(); };
    ui.fade(P.name, `${P.who}, ${P.room}`, () => (P.quiz ? quiz(finish) : classLesson(P.id, finish)));
  }
  /** A class, in person or catching up later: the reason, the idea, one question, the keys. */
  function classLesson(cls, then = () => {}) {
    const c = classById(cls), talk = CLASS_TALK[cls], idea = ideaOfClass(cls), L = LESSONS[cls];
    const ask = () => say(c.who, L.ask, L.options.map((t, i) => ({ t, f: () => {
      if (i !== L.right) return say(c.who, 'Not quite. ' + L.why, [{ t: 'Let me try again', f: ask }]);
      L.keys.forEach((k) => { if (!S.keys.includes(k)) S.keys.push(k); });
      S.ideas[idea.id] = 'seen';
      ui.toast('New keys: ' + L.label, 'good');
      then(); ui.hud();
      const job = talk.job, ready = jobOpen(S, job) && !S.fixed[job] && !missing(machineById(job)).length;
      ui.scene([[c.who, 'Right. ' + L.why], [c.who, talk.close]], ready ? [{ t: `Open ${machineById(job).name.toLowerCase()}`, f: () => openJob(job) }, { t: 'Later', alt: 1 }] : [{ t: 'Okay' }]);
    } })));
    say(c.who, talk.open, [{ t: 'Take out my tablet', f: () => ui.explain(idea.id, ask) }]);
  }
  function quiz(then = () => {}) {
    let right = 0;
    const go = (i) => {
      if (i === QUIZ.length) {
        S.story.quiz = right; then(); ui.hud();
        return say('Ms. Ortiz', quizVerdict(right) + ' Stay behind for a minute.', [{ t: 'Uh oh', f: story.afterQuiz }]);
      }
      const q = QUIZ[i];
      say(`Question ${i + 1} of ${QUIZ.length}`, q.ask, q.options.map((t, j) => ({ t, f: () => {
        if (j === q.right) right++;
        say(j === q.right ? 'Right' : 'Not this time', q.why, [{ t: i + 1 < QUIZ.length ? 'Next question' : 'Hand it in', f: () => go(i + 1) }]);
      } })));
    };
    say('Ms. Ortiz', 'Tablets in the bin. Three questions, and all you get is a pencil.', [{ t: 'Drop it in the bin', f: () => go(0) }]);
  }

  /* ---------- jobs ---------- */
  // Nobody meets code cold: an idea that no class teaches comes up on the
  // tablet just before the first program that needs it.
  function openJob(id) {
    const m = machineById(id), first = m.ideas.find((i) => !S.ideas[i] && !ideaById(i).cls);
    if (first) return ui.explain(first, () => openJob(id));
    S.met[id] = 1;
    ui.code(id);
  }
  /** Every check passed. Returns what the editor should say. */
  function passed(id) {
    if (S.fixed[id]) return null;
    S.fixed[id] = 1; S.flags.news = id;
    return machineById(id).hw ? 'All twenty, plus every other one we tried.' : 'It works. Every time, not just this time.';
  }
  function closed() {
    const id = S.flags.news;
    ui.hud();
    if (!id) return;
    delete S.flags.news;
    story.after(id);
  }
  function lockNote(id) {
    return [...new Set(missing(machineById(id)).map(teacherOf))].map((cls) => {
      const L = LESSONS[cls], c = classById(cls), P = today().find((x) => x.id === cls && !x.quiz), d = lessonDay(cls), it = L.keys.length > 1 ? 'them' : 'it';
      const when = P && !S.st[cls] && S.t < P.e ? `teaches ${it} in ${c.name}, ${fmtS(P.s)} today` : d > S.day ? `teaches ${it} in ${c.name} on ${DAYS[d].name}` : `can catch you up in the ${c.room.toLowerCase()}`;
      return `You don’t have ${L.label} yet. ${c.who} ${when}.`;
    }).join(' ');
  }

  /* ---------- money and names ---------- */
  function pay(cents, from) { S.coins += cents; S.story.earned += cents; ui.toast(`${from} gives you ${money(cents)}. You have ${money(S.coins)}.`, 'good'); ui.hud(); }
  function sign(id) {
    if (S.story.signed.includes(id)) return;
    S.story.signed.push(id);
    ui.toast(`${DEF[id].name} signs the form. That’s ${S.story.signed.length}.`, 'good'); ui.hud();
  }

  /* ---------- lunch, the bus and the end ---------- */
  function eat() {
    if (S.st.lunch) return ui.toast('You’ve eaten.');
    if (!S.tray) return say('An empty table', 'Mrs. Dot has the trays, up at the counter.');
    S.tray = false; S.st.lunch = 'ate';
    ui.scene(LUNCH[S.day]);
  }
  function tray() {
    if (S.st.lunch || S.tray) return say('Mrs. Dot', S.tray ? 'Any table, hon.' : 'Mystery tacos, hon. The mystery is what’s in the other ones.');
    S.tray = true;
    say('Mrs. Dot', 'Tacos. Take a tray, sit anywhere. Your friend saved you a seat and then ate off it.', [{ t: 'Thank you' }]);
  }
  function bus() {
    if (S.day === LAST_DAY) return S.story.over ? ui.ending() : say('Bus driver', 'Now? With that truck here? Dex would never forgive you.');
    const g = currentGoal(S);
    if (!g) return say('Bus driver', 'Half days all week. I leave at noon. You can sit on my bus till then and do nothing, I won’t tell anyone.', [{ t: 'Sit and do nothing', f: ui.evening }, { t: 'One second', alt: 1 }]);
    say('Bus driver', 'Half days all week, so I go when you go. You look like you’re in the middle of something.', [{ t: 'It’ll keep. Go home', f: ui.evening }, { t: 'I am, actually', alt: 1 }]);
  }
  function nextDay() {
    if (S.day >= LAST_DAY) return;
    const day = S.day + 1;
    Object.assign(S, morning(), { day });
    ui.morning();
  }
  function finale(short) {
    if (short > 0) S.coins += short;
    S.coins -= FEE; S.story.lent = Math.max(0, short);
    ui.fade('The library', 'Grimsby walks there faster than you’ve ever seen him walk', () => {
      Object.assign(S.p, { x: 37, y: 4, d: 2 });
      Object.assign(S.npc.find((n) => n.id === 'grim'), { x: 38, y: 5, d: 3 });
      ui.hud();
      ui.scene([
        ['Principal Grimsby', 'Someone moved the chair. It goes further back than that.'],
        ['Dex', '4,210. H.G. … Your door says Howard Grimsby.'],
        ['Principal Grimsby', 'There were two of us in the computer club in 1987. Dennis was forty points behind me, and he was getting better.'],
        ['Principal Grimsby', 'So I erased the crash rule. If nobody could lose, no game could finish. And if no game finished, nobody could beat me.'],
        ['Principal Grimsby', 'I was going to put it back. Then it was June.'],
      ], [{ t: 'I put it back', f: () => say('Principal Grimsby', 'So you did. One round. Then I’ll sign.', [{ t: 'You’re on', f: () => ui.duel(afterDuel) }]) }]);
    });
  }
  function afterDuel(r) {
    S.story.over = 1; S.story.duel = r; S.t = Math.max(S.t, BELL);
    ui.hud();
    ui.scene([
      ['Principal Grimsby', r === 'won' ? 'You cut me off. Dennis used to cut me off.' : r === 'tie' ? 'Both of us. At once. That’s what I get.' : 'Still got it. Don’t tell anyone I said that. Tell Dennis.'],
      ['Principal Grimsby', 'Give me the pen.'],
    ], [{ t: 'Hand over the form', f: ui.ending }]);
  }

  const api = {
    S: () => S, scene: ui.scene, openJob, pay, sign, classLesson, quiz: () => quiz(), hud: ui.hud, finale,
    explainIdea: (id) => ui.explain(id), name: (id) => DEF[id].name,
    catchUp: (cls) => say(classById(cls).who, 'You missed it. Sit down, it won’t take long.', [{ t: 'Catch me up', f: () => classLesson(cls) }, { t: 'Later', alt: 1 }]),
    missedClass: (cls) => S.day > lessonDay(cls) || S.st[cls] === 'absent' || (S.day === lessonDay(cls) && done({ id: cls })),
  };
  const story = createStory(api);
  const talk = (id) => (id === 'dot' ? tray() : story.talk(id));

  /** What to do now: { text, why, at, day }. With nothing left today, that's the bus. */
  function goal() {
    const g = currentGoal(S), P = g && today().map((c) => ({ ...c, at: fmtS(c.s) })).find((c) => !S.st[c.id] && S.t < c.e && g.at.z === c.id);
    if (!g) return S.story.over ? { id: 'over', text: 'The computer stays. Wander around, or play Light Bikes', why: 'That’s the story so far.', at: { m: 'bikes' } } : { id: 'home', text: 'Go home. The bus is out front', why: 'You’re done for today.', at: { bus: 1 } };
    let at = typeof g.at === 'function' ? g.at(S) : g.at;
    if (at.z && !P) at = { n: { math: 'ortiz', science: 'kwan', english: 'bell', history: 'abbott' }[at.z] };
    return { id: g.id, text: typeof g.text === 'function' ? g.text(S, P) : g.text, why: g.why, at };
  }

  return {
    S, tick, check, sit, talk, openJob, passed, closed, lockNote, missing, eat, bus, nextDay, goal, inSession, nextClass, today, done,
    load(d) { if (validState(d)) Object.assign(S, d); }, reset() { Object.assign(S, freshState()); },
  };
}
