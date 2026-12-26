// The story: four days, from a stolen dollar to a computer club.
//
// Everything anybody says is in this file. The rules for adding to it:
//   - Somebody wants something, and says so, before any code shows up.
//   - A class comes after the job it helps with, so the player already knows
//     what the new key is for.
//   - Nobody explains what the player can find out by trying it.
//   - Two or three sentences per box. If a line could be cut, cut it.
//
// Three parts: DAYS (what's on when), GOALS (the one thing to do now, in
// order) and TALK (what each person says). game.js runs all three.
import { machineById, LESSONS } from './machines.js';

const hm = (h, m) => (h * 60 + m) * 60;
export const FEE = 1500, NAMES = 5;
export const money = (c) => (c % 100 ? '$' + (c / 100).toFixed(2) : '$' + c / 100);

/* ---------- the week ---------- */
const CLASS = {
  math: { id: 'math', name: 'Math', zone: 'math', room: 'Math room', who: 'Ms. Ortiz' },
  science: { id: 'science', name: 'Science', zone: 'science', room: 'Science lab', who: 'Dr. Kwan' },
  english: { id: 'english', name: 'English', zone: 'english', room: 'English room', who: 'Mr. Bell' },
  history: { id: 'history', name: 'History', zone: 'history', room: 'History room', who: 'Mr. Abbott' },
};
export const classById = (id) => CLASS[id];
const slot = (id, h, m, more) => ({ ...CLASS[id], s: hm(h, m), e: hm(h, m) + 45 * 60, ...more });

export const DAYS = [null,
  { name: 'Tuesday', small: 'Westbrook High', classes: [slot('math', 8, 20, { board: 'P. 112 due TOMORROW. Yes, all of it.' })] },
  { name: 'Wednesday', small: 'Two days until the truck', classes: [slot('science', 8, 20, { board: 'WHO UNPLUGGED THE FREEZER' }), slot('english', 9, 20, { board: 'If ____, then ____, else ____.' })] },
  { name: 'Thursday', small: 'One day until the truck', classes: [slot('math', 8, 20, { quiz: true, board: 'QUIZ. Tablets in the bin.' }), slot('history', 9, 20, { board: 'The election of 1790: what went wrong?' })] },
  { name: 'Friday', small: 'The truck comes at two', classes: [] },
];
export const LAST_DAY = 4;
/** The day a class teaches its keys. */
export const lessonDay = (cls) => DAYS.findIndex((d) => d && d.classes.some((c) => c.id === cls && !c.quiz));

/** What the teacher says around the lesson. */
export const CLASS_TALK = {
  math: { open: 'Page 112 is due tomorrow, and I’ve heard the groaning. Let’s do number one together. 29 eggs, and the cartons hold 12.',
    close: 'That’s the whole page. The numbers change. The question doesn’t.', job: 'eggs' },
  science: { open: 'Somebody unplugged the freezer last night. I have a list of temperatures, and I need to know which samples were still frozen. So I don’t want a number back. I want a yes or a no.',
    close: 'Watch the edge. Every mistake I’ve ever marked on this lab was at exactly 0 or exactly 100.', job: 'lab' },
  english: { open: '“If it rains, bring a coat, or else wear a hat.” Every sentence like that is a fork in the road. You only ever walk down one side.',
    close: 'And if you need three roads, put a second fork on one of them. That’s all of grammar, really. Don’t tell the others.', job: 'lab' },
  history: { open: 'In 1790 this town let a ten-year-old vote. The clerk wasn’t bribed. He just read one sentence in the wrong order.',
    close: 'The clerk felt terrible about it. The ten-year-old’s side won by one vote.', job: 'charter' },
};

/* ---------- what the player has done ---------- */
export const freshStory = () => ({ milo: 0, erdos: 0, dex: 0, deal: {}, signed: [], quiz: null, retake: 0, bikes: 0, over: 0, earned: 0 });
const T = (S) => S.story;
const signed = (S, id) => T(S).signed.includes(id);
const paidFor = (S, id) => ['sold', 'taught'].includes(T(S).deal[id]);
const asked = (S, id) => T(S).deal[id] === 'asked';
const said = (S, id) => !!T(S).deal[id];
const knows = (S, cls) => LESSONS[cls].keys.every((k) => S.keys.includes(k));

/** Jobs that are open on the tablet. */
export const jobOpen = (S, id) => (id === 'change' ? T(S).milo > 0 : id === 'check' ? !!T(S).deal.check : machineById(id).hw ? said(S, id) && T(S).deal[id] !== 'no' : !!S.met[id]);

/* ---------- goals ---------- */
const lesson = (id, day, cls, why) => ({
  id, day, why, at: { z: cls }, done: (S) => knows(S, cls),
  text: (S, P) => (P ? `${CLASS[cls].name} with ${CLASS[cls].who}, ${P.at}. Take any desk` : `${CLASS[cls].who} can catch you up, ${CLASS[cls].room.toLowerCase()}`),
});
const deliver = (id, day, job, who, name, where) => ({ id, day, at: { n: who }, text: `Take the ${where} to ${name}`, why: 'It’s finished. Decide what it’s worth.', done: (S) => paidFor(S, job) || T(S).deal[job] === 'no' });

export const GOALS = [
  { id: 'milo', day: 1, at: { n: 'milo' }, text: 'Find Milo. He’s inside the front doors, by the juice machine', why: 'He texted you: “it ATE my DOLLAR”', done: (S) => T(S).milo > 0 },
  { id: 'change', day: 1, at: { m: 'change' }, text: 'Write the juice machine’s missing rule', why: 'It kept Milo’s dollar and gave no change. The part that works out the change is blank.', done: (S) => S.fixed.change },
  { id: 'dex', day: 1, at: { n: 'dex' }, text: 'Find Dex in the library, top right of the map', why: 'Prof. Erdős says Dex has a better problem, and less time.', done: (S) => T(S).dex > 0 },
  { id: 'brock', day: 1, at: { n: 'brock' }, text: 'Brock wants a word. He’s in the main hall', why: 'The club form costs $15. Brock looks like somebody with a problem.', done: (S) => said(S, 'eggs') },
  lesson('math', 1, 'math', 'Page 112 is all leftovers, and you don’t have a key for leftovers.'),
  { id: 'eggs', day: 1, at: { job: 'eggs' }, text: 'Write one rule for all of page 112', why: 'Twenty problems about eggs. Same question every time.', done: (S) => S.fixed.eggs || T(S).deal.eggs === 'no' },
  deliver('eggs2', 1, 'eggs', 'brock', 'Brock', 'answers'),
  { id: 'mop', day: 1, at: { m: 'mop' }, text: 'Get the mop bot unstuck, main hall', why: 'Prof. Erdős has $2 on it, and people keep slipping.', done: (S) => S.fixed.mop },

  { id: 'theo', day: 2, at: { n: 'theo' }, text: 'Theo is waving at you in the main hall', why: 'Word got round about page 112.', done: (S) => said(S, 'lab') },
  lesson('science', 2, 'science', 'Theo’s sheet asks which samples are ice. You need a way to ask questions about a number.'),
  lesson('english', 2, 'english', 'You can ask the question now. Theo’s sheet wants a word for the answer: ice, water or steam.'),
  { id: 'lab', day: 2, at: { job: 'lab' }, text: 'Write the rule for Theo’s lab sheet', why: 'Twenty temperatures. Each one is ice, water or steam.', done: (S) => S.fixed.lab || T(S).deal.lab === 'no' },
  deliver('lab2', 2, 'lab', 'theo', 'Theo', 'lab sheet'),
  { id: 'sam', day: 2, at: { n: 'sam' }, text: 'See what’s wrong with Sam, in the gym', why: 'Sam has been fetching balls all week. There’s a robot for that.', done: (S) => S.met.drone },
  { id: 'drone', day: 2, at: { m: 'drone' }, text: 'Teach the drone to fetch', why: 'It hovers, so Sam does the fetching. Prof. Erdős has $3 on it.', done: (S) => S.fixed.drone },

  { id: 'ana', day: 3, at: { n: 'ana' }, text: 'Ana is stuck on something, main hall', why: 'She’s read the same sentence nine times.', done: (S) => said(S, 'charter') },
  { id: 'quiz', day: 3, at: { z: 'math' }, why: 'Ms. Ortiz said tablets in the bin.', text: (S, P) => (P && P.quiz ? `Math quiz, ${P.at}. Take any desk` : 'Ms. Ortiz still has a quiz with your name on it, math room'), done: (S) => T(S).quiz !== null },
  { id: 'check', day: 3, at: { job: 'check' }, text: 'Build Ms. Ortiz a checker', why: 'It has to say right or wrong without giving away the answer.', done: (S) => S.fixed.check },
  { id: 'check2', day: 3, at: { n: 'ortiz' }, text: 'Take the checker to Ms. Ortiz', why: 'The retake is at lunch.', done: (S) => T(S).retake },
  lesson('history', 3, 'history', 'Ana’s charter is all “or” and “and”. You don’t have keys for those.'),
  { id: 'charter', day: 3, at: { job: 'charter' }, text: 'Turn Ana’s charter into a rule', why: 'One sentence from 1790. Twenty people who want to vote.', done: (S) => S.fixed.charter || T(S).deal.charter === 'no' },
  deliver('charter2', 3, 'charter', 'ana', 'Ana', 'list of voters'),

  { id: 'names', day: 4, at: (S) => ({ n: ['milo', 'sam', 'brock', 'theo', 'ana'].find((n) => !signed(S, n)) }), text: (S) => `Get five names on the club form. You have ${T(S).signed.length}`, why: 'Ask the people you’ve helped.', done: (S) => T(S).signed.length >= NAMES },
  { id: 'bikes', day: 4, at: { m: 'bikes' }, text: 'Write the crash rule for Light Bikes', why: 'The form says “one working project”. A game nobody can lose isn’t working.', done: (S) => S.fixed.bikes },
  { id: 'grim', day: 4, at: { n: 'grim' }, text: 'Take the form to Principal Grimsby, front office', why: 'Fifteen dollars, five names, one working project.', done: (S) => T(S).over },
];
/** The one thing to do now, or null when today is done. */
export const currentGoal = (S) => GOALS.find((g) => g.day <= S.day && !g.done(S)) || null;

/* ---------- small talk ---------- */
const KIDS = {
  1: ['My tablet asked me to rate my sandwich.', 'They blocked the calculator. On a school tablet. The calculator.', 'I heard someone lives in the boiler room.', 'Somebody got Brock’s page 112 to do itself? No? Not yet?', 'The mop bot’s been on the same square since seven.'],
  2: ['Was it you who fixed the juice machine? I got change. I didn’t know what to do with it.', 'Dr. Kwan’s freezer smells like a decision someone made.', 'Everyone’s page 112 looks weirdly good.', 'Sam says the drone is lazy. I didn’t know they could be lazy.'],
  3: ['Quiz. Today. Nobody told me. Everybody told me, but nobody TOLD me.', 'I’ve been a ten-year-old. I’d have voted for more recess.', 'Dex made a poster. It just says CLUB.', 'A truck tomorrow, for one computer?'],
  4: ['Is the club real? Do you need to be good at anything?', 'There’s a man outside with a truck and he’s eating a sandwich.', 'I played the library game for an hour and nothing happened. Is that the game?', 'Mr. Abbott is still talking about the clerk.'],
};
const LINES = {
  bell: (S) => (S.day < 2 ? 'I diagram menus for fun. You’re early for my class, by a day.' : S.day === 4 ? '“If the form is signed, then the computer stays, else—” Well. Off you go.' : 'Read something this week that nobody assigned you.'),
  kwan: (S) => (S.day < 2 ? 'Don’t touch the freezer. Nobody touches the freezer.' : S.day === 2 ? 'I’ll find out who unplugged it.' : 'It was me. I unplugged the freezer. I needed the socket for my kettle.'),
  abbott: (S) => (S.day < 3 ? 'Ask me about 1790 on Thursday. I’m saving it.' : 'She did own the farm, you know. Forty acres. Ten years old.'),
  ruiz: (S) => (S.fixed.drone ? 'I had a budget line for ball fetching. Now I don’t know what to do with myself.' : 'Sam’s a good kid. Great fetcher. That isn’t what the sport is.'),
  pell: (S) => (T(S).over ? 'You may be loud on Mondays. On Mondays only.' : 'That computer has been in this library longer than I have. I’ll be sorry to see it go, and I’ll deny I said so.'),
  priya: (S) => (S.fixed.mop ? 'The floor’s wet. The whole floor, all day. I can’t chase anyone on this. Did you do that on purpose?' : 'That robot’s been mopping one square since seven. Three people slipped, and I had to write them up for running.'),
};

/* ---------- people ---------- */
// Each job somebody buys can be sold or explained. Explaining pays less, and
// it's the player who has to find the words.
const DEALS = {
  eggs: { who: 'brock', name: 'Brock', full: 300, less: 100,
    done: 'That’s all twenty? I was still sharpening my pencil.', sell: 'Here are the answers. $3', teach: '$1, and I show you how it works',
    sold: 'I’m not even going to read it. I’ll tell people about you.',
    ask: 'Okay. So it’s 29 eggs. What do I do?', options: [
      ['Divide 29 by 12', 'Calculator says 2.4166. What’s two point four one six six of an egg?'],
      ['Take out 12 until you can’t. What’s left?', null],
      ['The tablet says 5', 'Cool. And on Thursday, when it’s in the bin, do I ask the bin?']],
    got: '29. 17. 5… five. Is that the whole page? It’s just that, twenty times?' },
  lab: { who: 'theo', name: 'Theo', full: 400, less: 150,
    done: 'Twenty, just like that. Did you even look at them?', sell: 'Nope. $4', teach: '$1.50, and I show you how it works',
    sold: 'Straight in the folder. I’m going to eat a second lunch.',
    ask: 'Number six is exactly 0. So is that ice, or is it water?', options: [
      ['Somewhere in the middle', 'There isn’t a box for the middle.'],
      ['That probably won’t come up', 'It’s number six.'],
      ['The sheet says 0 or colder is ice', null]],
    got: 'So it’s not a trick, you just have to notice the “or”. Oh, Kwan’s going to ask about that one, isn’t she? She is. I’m ready.' },
  charter: { who: 'ana', name: 'Ana', full: 400, less: 150,
    done: 'You got a sentence to do that? The sentence did that?', sell: 'Here’s the list. $4', teach: '$1.50, and I show you how it works',
    sold: 'Thank you. I never want to hear the word “charter” again.',
    ask: 'I had it as “land, or tax and 21”. Yours says “land or tax, and 21”. Isn’t that the same words?', options: [
      ['Yours lets a ten-year-old in, if she has a farm', null],
      ['It’s the same thing', 'Then what did the clerk get wrong?'],
      ['Mine looks neater', 'Mr. Abbott doesn’t give marks for neat. I’ve tried.']],
    got: 'Because she’d get in on the land and never reach the 21. So where you put the pause decides who runs the town. That’s kind of terrifying.' },
};

/**
 * g is the game: S(), scene(lines, choices), openJob(id), pay(cents, note),
 * sign(id), classLesson(cls), quiz(), hud(), finale(), goHome().
 */
export function createStory(g) {
  const S = () => g.S();
  const pad = (t = 'Okay') => [{ t }];

  function sell(job) {
    const d = DEALS[job];
    T(S()).deal[job] = 'sold';
    g.pay(d.full, d.name);
    g.scene([[d.name, d.sold]]);
  }
  function explain(job, then) {
    const d = DEALS[job];
    const ask = (line) => g.scene([[d.name, line]], d.options.map(([t, wrong]) => ({ t, f: () => (wrong ? ask(wrong) : then()) })));
    ask(d.ask);
  }
  function teach(job) {
    const d = DEALS[job];
    explain(job, () => { T(S()).deal[job] = 'taught'; g.pay(d.less, d.name); g.scene([[d.name, d.got], ...(job === 'eggs' ? [[d.name, 'Tell anyone I said thanks and I’ll deny it.']] : [])]); });
  }
  const handOver = (job) => g.scene([[DEALS[job].name, DEALS[job].done]], [{ t: DEALS[job].sell, f: () => sell(job) }, { t: DEALS[job].teach, f: () => teach(job) }]);
  const offer = (job, lines, yes) => g.scene(lines, [{ t: yes, f: () => { T(S()).deal[job] = 'asked'; g.hud(); } }, { t: 'Do your own homework', alt: 1, f: () => { T(S()).deal[job] = 'no'; g.hud(); g.scene([[DEALS[job].name, { eggs: 'I tried. It took me ten minutes to do one. I’ll be here, if you change your mind.', lab: 'Harsh. Fair, but harsh. I’ll be around.', charter: 'I’m trying to. That’s the problem. Find me if you change your mind.' }[job]]]); } }]);

  /** Somebody who should already get it, asked for their name. */
  const pen = (id, line, t = 'Sign here') => g.scene(Array.isArray(line) ? line : [[g.name(id), line]], [{ t, f: () => g.sign(id) }, { t: 'Later', alt: 1 }]);
  /** Somebody who was sold the answers, or turned away. They want the explanation first. */
  const pen2 = (id, job, line) => g.scene([[g.name(id), line]], [{ t: 'You’re right. Let me show you', f: () => explain(job, () => g.scene([[g.name(id), DEALS[job].got], [g.name(id), 'Okay. Give me the pen.']], [{ t: 'Here', f: () => { T(S()).deal[job] = 'taught'; g.sign(id); } }])) }, { t: 'Later', alt: 1 }]);

  const TALK = {
    milo() {
      const s = S(), t = T(s);
      if (!t.milo) {
        return g.scene([
          ['Milo', 'It ate my dollar. Juice is 65 cents, I put in 100, and it said “THANK YOU” and turned its light off.'],
          ['Milo', 'But look. There’s an app on the new tablets called Math Forge, and it opens anything in this building with a plug. Here’s the bit that works out your change.'],
          ['Milo', 'It’s blank. Nobody ever wrote it.'],
        ], [{ t: 'Give me the tablet', f: () => { t.milo = 1; g.hud(); g.openJob('change'); } }, { t: 'In a second', alt: 1 }]);
      }
      if (!s.fixed.change) return g.scene([['Milo', 'I want my 35 cents. It’s not about the money. It’s a bit about the money.']], [{ t: 'Open the machine', f: () => g.openJob('change') }, { t: 'Later', alt: 1 }]);
      if (t.dex && !signed(s, 'milo')) return pen('milo', 'A computer club? What do I have to do? Is it a lot of sitting?', 'It’s a lot of sitting. Sign here');
      if (t.over) return g.scene([['Milo', 'I’m vice president of juice. I made that up, but Dex wrote it down.']]);
      return g.scene([['Milo', { 1: 'I’ve bought three juices. I don’t even like juice. I just like getting change.', 2: 'People keep asking me if I know you. I say yes. It’s going great for me.', 3: 'Three questions with no tablet. I’m going to be sick on the floor. The mop bot will get it.', 4: 'The truck guy’s name is Gary. He says two o’clock is two o’clock.' }[s.day]]]);
    },
    erdos() {
      const s = S(), t = T(s);
      if (!s.fixed.change) return g.scene([['Prof. Erdős', 'Your friend has lost a dollar. I have been watching that machine all week. It is a very small problem, and very annoying. My favourite kind.']]);
      if (!t.erdos) return afterJuice();
      const next = ['mop', 'drone', 'check', 'bikes'].find((id) => !s.fixed[id]);
      const l = !next ? 'I have run out of problems here. That has not happened to me often. I will have to give another lecture.'
        : next === 'mop' ? 'The robot in the hall reaches square 39 and cannot imagine what comes next. Two dollars, if you can.'
          : next === 'drone' ? (s.day < 2 ? 'You have cost me three dollars. Good. Come back tomorrow, I want to look at the gym.' : 'The drone in the gym knows where it is and where the ball is, and does nothing about it. I know people like that. Three dollars.')
            : next === 'check' ? (t.deal.check ? 'A machine that says no and won’t say why. Three dollars. Be kind with it.' : 'People pay you to know things for them. Watch what happens on Thursday to the ones who only paid.')
              : s.day < 4 ? 'The boy in the library is running out of days.' : 'Five dollars for the crash rule. And think about the corners. Everybody forgets a side.';
      return g.scene([['Prof. Erdős', l]]);
    },
    dex() {
      const s = S(), t = T(s);
      if (!t.dex) {
        return g.scene([
          ['Dex', 'Read the note. “REMOVAL, FRIDAY, 2:00.” A truck’s taking this computer, and they’re putting a tablet charger where it was.'],
          ['Dex', 'It’s from 1985 and it has one game, Light Bikes. It’s the only screen in this building the school can’t lock.'],
          ['Dex', 'Except the game’s broken. You can’t lose. Hit a wall, hit a trail, nothing happens. Somebody went into the code and erased the crash rule.'],
        ], [{ t: 'Who would do that?', f: () => g.scene([
          ['Dex', 'No idea. But if nobody can lose, no game ever ends, so the high score can’t change. 4,210. H.G., 1987.'],
          ['Dex', 'Grimsby says the computer can stay if it belongs to a club. So I got the form. Fifteen dollars, five names, one working project.'],
          ['Dex', 'So far I’ve got my name.'],
        ], [{ t: 'Put mine down too', f: () => {
          t.dex = 1; t.signed = ['you', 'dex']; g.hud();
          g.scene([['Dex', 'That’s two. I put the form on your tablet. Now we need money, and you just got a dollar for fixing a juice machine.'], ['Dex', 'Half this school would pay to not do things. Go and find them.']]);
        } }, { t: 'Let me think', alt: 1 }]) }]);
      }
      if (t.over) return g.scene([['Dex', 'Members so far who want to make their own game: all of them. Monday’s going to be loud.']]);
      if (s.fixed.bikes) return g.scene([['Dex', t.signed.length >= NAMES ? 'That’s everything on the form. Go, before Gary finishes his sandwich.' : `It works, and we have ${t.signed.length} names. We need five.`]]);
      const again = { t: 'How does the screen work?', alt: 1, f: () => g.explainIdea('state') };
      return g.scene([['Dex', { 1: `${money(FEE)}, five names, a working project. You’ve got ${money(s.coins)} and two names. It’s fine. It’s only Tuesday.`, 2: 'I tried guessing the crash rule. I guessed “crash = true”. You die before you start. Technically, though, you do die.', 3: 'I put up a poster. It says CLUB. I ran out of room.', 4: 'It’s today. I can’t write the crash rule, I tried all night. Mine checks for trails, and then the bike just leaves the screen and I have to restart the computer.' }[s.day]]], [{ t: s.day === 4 ? 'Let me try' : 'Okay', f: () => { if (s.day === 4) g.openJob('bikes'); } }, again]);
    },
    brock() {
      const s = S(), t = T(s), d = t.deal.eggs;
      if (!t.dex) return g.scene([['Brock', 'What.']]);
      if (!d) {
        return offer('eggs', [
          ['Brock', 'You’re the one who fixed the juice machine.'],
          ['Brock', 'Page 112. Twenty problems about eggs, due tomorrow. If I’m failing math on Friday I’m off the wrestling team.'],
          ['Brock', 'They’re all like, 29 eggs, a carton holds 12, how many left over. I did one. It took ten minutes. I’ve got three dollars.'],
        ], 'Send me the page');
      }
      if (s.day >= 3 && t.quiz !== null && !signed(s, 'brock')) {
        if (!t.retake) return g.scene([['Brock', d === 'taught' ? 'Nine out of ten. NINE. Coach thinks I cheated.' : 'I failed it. The tablet was in the bin and I had nothing. Three dollars, and I had nothing.']], pad(d === 'taught' ? 'Nice' : 'I’m working on it'));
        return pen('brock', d === 'taught'
          ? [['Brock', 'Nine out of ten, and I drew the eggs. You want my name on something? Is there a uniform?']]
          : [['Brock', 'That checker thing of yours just kept saying false. False, false. So I kept taking out twelves until it said true.'], ['Brock', 'Eight out of ten on the retake. It never told me one answer. I hated it. What are we signing?']]);
      }
      if (d === 'no' && s.day < 3) return offer('eggs', [['Brock', 'Page 112. Still got three dollars. Still got twenty problems.']], 'Fine. Send it over');
      if (d === 'asked') return s.fixed.eggs ? handOver('eggs') : g.scene([['Brock', knows(s, 'math') ? 'No rush. I mean, some rush.' : 'Ortiz is doing leftovers in class. You go. I’ll be here, guarding this wall.']]);
      if (signed(s, 'brock')) return g.scene([['Brock', 'If the club ever needs anything moved, I move things.']]);
      return g.scene([['Brock', d === 'taught' ? 'I did the next page on my own. Don’t make a face.' : 'We’re good. You ever need anything carried, ask.']]);
    },
    theo() {
      const s = S(), t = T(s), d = t.deal.lab, e = t.deal.eggs;
      if (s.day < 2) return kid('theo');
      if (!d) {
        return offer('lab', [
          ['Theo', e === 'sold' ? 'Brock’s selling copies of page 112 for a dollar. I bought one. Everybody bought one. They’re all the same page.' : e === 'taught' ? 'Brock did page 112 himself. He’s told everyone. He’s told the lunch lady.' : 'You’re the juice machine person, right? You fix things?'],
          ['Theo', 'Dr. Kwan gave us twenty temperatures. For every one you write ice, water or steam. Twenty! I’d pay four dollars to not.'],
        ], 'Send me the sheet');
      }
      if (d === 'asked') return s.fixed.lab ? handOver('lab') : g.scene([['Theo', 'I’ve written “ice” three times. My hand’s cold.']]);
      if (t.dex && !signed(s, 'theo')) {
        if (d === 'taught') return pen('theo', 'Kwan did ask about zero. I said “or colder” before she finished. She wrote something down! What’s the club, is it more of that?');
        if (s.day >= 3) return pen2('theo', 'lab', d === 'sold' ? 'Kwan asked me, in front of everybody, what happens at exactly zero. I said “it depends”. That was your four dollars. You want my NAME?' : 'I did it by hand. I got the zero one wrong, the hundred one wrong, and a cramp. And now you want my name?');
        if (d === 'no') return offer('lab', [['Theo', 'I’m on number four. Of twenty. Four dollars, still.']], 'Fine. Send it over');
      }
      return g.scene([['Theo', signed(s, 'theo') ? 'I’ve got an idea for a game about ice. And water. And… you get it.' : 'Best four dollars I ever spent. Probably.']]);
    },
    sam() {
      const s = S(), t = T(s);
      if (s.fixed.drone) {
        if (t.dex && !signed(s, 'sam')) return pen('sam', 'I played. Actual basketball. I was bad at it! It was great. Whatever you’re signing people up for, yes.');
        return g.scene([['Sam', 'It’s very good at fetching. It fetched someone’s shoe.']]);
      }
      if (s.day < 2) return g.scene([['Sam', 'Sorry, can’t talk, ball’s over there.']]);
      s.met.drone = 1;
      return g.scene([['Sam', 'That drone is supposed to fetch the balls. It hovers. So I fetch the balls.'], ['Sam', 'I joined this team to play basketball. I’m the backup for a robot that doesn’t work.']], [{ t: 'Let me see the drone', f: () => g.openJob('drone') }, { t: 'Later', alt: 1 }]);
    },
    ana() {
      const s = S(), t = T(s), d = t.deal.charter;
      if (s.day < 3) return kid('ana');
      if (!d) {
        return offer('charter', [
          ['Ana', 'Mr. Abbott gave us the town charter and twenty people who lived here in 1790. We have to say who was allowed to vote.'],
          ['Ana', 'It’s one sentence. I’ve read it nine times and it gets longer. Four dollars, if you can make it make sense.'],
        ], 'Let me read it');
      }
      if (d === 'asked') return s.fixed.charter ? handOver('charter') : g.scene([['Ana', '“Any person who owns land or pays the tax may vote…” Ten times, now.']]);
      if (!signed(s, 'ana') && t.dex) {
        if (d === 'taught') return pen('ana', 'I asked Mr. Abbott what happens if you move one comma. He sat down. I think he was happy. Is your club like that?');
        if (s.day >= 4) return pen2('ana', 'charter', d === 'sold' ? 'Mr. Abbott asked me if a ten-year-old with a farm could vote. I said yes. He asked why. I said “the list”. So, no, I don’t think I’ll sign.' : 'I got eleven out of twenty. I let in a ten-year-old. You want me in a club for THIS?');
        if (d === 'no') return offer('charter', [['Ana', 'I’ve started seeing the word “or” when I close my eyes. Four dollars.']], 'Okay. Let me read it');
      }
      return g.scene([['Ana', signed(s, 'ana') ? 'I want to make a game where you’re the clerk.' : 'I’m free. I’m going to go and read something with pictures.']]);
    },
    grim() {
      const s = S(), t = T(s);
      if (t.over) return g.scene([['Principal Grimsby', 'Mondays. Three o’clock. I’ll bring my own chair.']]);
      const form = t.dex && s.fixed.bikes && t.signed.length >= NAMES;
      if (!form) return g.scene([['Principal Grimsby', { 1: 'That old computer has had its day. No, I don’t know who H.G. was. Shouldn’t you be somewhere?', 2: 'Rules are rules. A club needs fifteen dollars, five names and a working project. That one doesn’t work. It hasn’t worked since, well. For a long time.', 3: 'People keep getting change from the juice machine. I’ve had to update the budget.', 4: t.dex ? 'Two o’clock. I’m not a monster. Bring me a finished form before then and I’ll read it.' : 'A truck is coming at two. Don’t park anything by the doors.' }[s.day]]]);
      const short = FEE - s.coins;
      return g.scene([
        ...(short > 0 ? [['Milo', `Wait, wait. How much are you short? ${money(short)}? Here. It’s all juice change. You owe me.`]] : []),
        ['Principal Grimsby', `Fifteen dollars. ${['', '', '', '', '', 'Five', 'Six', 'Seven'][t.signed.length]} names. “One working project.”`],
        ['Principal Grimsby', 'There’s no working project on that computer. I happen to know that.'],
      ], [{ t: 'There is now', f: () => g.finale(short) }, { t: 'One minute', alt: 1 }]);
    },
    ortiz() {
      const s = S(), t = T(s);
      if (!knows(s, 'math') && g.missedClass('math')) return g.catchUp('math');
      if (s.day < 3 || t.over) return g.scene([['Ms. Ortiz', t.over ? 'I hear Mondays are taken. I’ll bring snacks.' : knows(s, 'math') ? 'You’ve got it. There’s a quiz on Thursday, so keep hold of it.' : 'Class is at 8:20.']], again('math'));
      if (t.quiz === null) return g.scene([['Ms. Ortiz', 'Ah. There you are. Tablet in the bin, please.']], [{ t: 'Take the quiz', f: g.quiz }, { t: 'Not yet', alt: 1 }]);
      if (!t.deal.check) return afterQuiz();
      if (!s.fixed.check) return g.scene([['Ms. Ortiz', 'True or false, and not a word more. Lunch isn’t far off.']], again('math'));
      if (!t.retake) {
        t.retake = 1; g.hud();
        return g.scene([
          ['Ms. Ortiz', 'So it knows the answer, and it won’t tell them.'],
          ['Ms. Ortiz', 'I’ve been trying to do that with my face for nineteen years.'],
          ['Ms. Ortiz', 'Go on, they’re already lining up. And whoever wrote page 112 can consider it forgotten.'],
        ]);
      }
      return g.scene([['Ms. Ortiz', 'Eleven people took the retake. Ten passed. The other one is Milo, and he’s close.']], again('math'));
    },
  };
  const again = (cls) => [{ t: 'Okay' }, { t: 'Go over leftovers again', alt: 1, f: () => g.explainIdea(cls === 'math' ? 'mod' : cls) }];
  function kid(id) {
    const l = KIDS[S().day], i = [...id].reduce((n, c) => n + c.charCodeAt(0), 0) + Math.floor(S().turn / 25);
    return g.scene([[g.name(id), l[i % l.length]]]);
  }

  function afterJuice() {
    const s = S();
    T(s).erdos = 1;
    const own = !s.ws.change.shown;
    g.scene([
      ['Milo', '35 cents! That’s MY 35 cents!'],
      ['Prof. Erdős', 'Thirty-five is right for him. What about the next person?'],
      ['Prof. Erdős', 'Ah, I see your tablet tried two hundred more of them. Good. Anybody can be right once.'],
      ['Prof. Erdős', `I am a mathematician. I am between lectures, and the boiler room is warm. When I see a nice problem I put money on it. ${own ? 'This one was a dollar.' : 'This one was a dollar, but I saw you press Show me. Read what it wrote. The next one is yours.'}`],
      ['Prof. Erdős', 'The boy in the library has a better problem than juice. He also has less time.'],
    ], [{ t: own ? 'Take the dollar' : 'Fair', f: () => { if (own) g.pay(100, 'Prof. Erdős'); g.hud(); } }]);
  }
  function afterQuiz() {
    const s = S(), t = T(s), d = t.deal.eggs;
    const what = d === 'taught' ? [
      ['Ms. Ortiz', 'Brock got nine out of ten. I asked him how. He drew me eggs, and then he told me who drew them for him.'],
      ['Ms. Ortiz', 'The rest of the class didn’t have you. Eleven of them failed.'],
    ] : d === 'sold' ? [
      ['Ms. Ortiz', 'On Wednesday, eleven people handed in the same page 112. Same answers, same spelling mistake. Today all eleven failed.'],
      ['Ms. Ortiz', 'I’m not going to ask who wrote it. I’ll just say that whoever it was understands this better than the people who paid for it.'],
    ] : [
      ['Ms. Ortiz', 'Eleven people failed that. They’ve all done page 112. None of them could tell me which answers were wrong.'],
    ];
    g.scene([...what,
      ['Ms. Ortiz', 'There’s a retake at lunch. If I give them answers, they’ll copy them. What they need is something that tells them which ones they got wrong, and then stops talking.'],
    ], [{ t: 'I can build that', f: () => { t.deal.check = 'asked'; g.hud(); g.openJob('check'); } }]);
  }

  /** Something to say when a machine or a page gets finished, or null. */
  const AFTER = {
    change: afterJuice,
    eggs: () => g.scene([['Page 112', 'All twenty, from one rule. It would do the next two hundred too.']], [{ t: 'Better find Brock' }]),
    lab: () => g.scene([['Lab sheet', 'Twenty samples, twenty words. The one at exactly 0 says ice.']], [{ t: 'Better find Theo' }]),
    charter: () => g.scene([['Town charter', 'Twenty people from 1790, sorted. Nobody under 21 got in.']], [{ t: 'Better find Ana' }]),
    mop: (own) => g.scene([['Prof. Erdős', 'Eggs in a carton, a robot in a hallway. It is the same idea in two hats.'], ['Priya, hall monitor', 'It’s wet. The whole floor is wet. How am I supposed to chase people on this?']], reward(own, 200)),
    drone: (own) => g.scene([['Sam', 'It’s got it. It’s GOT it! I’m free!'], ['Sam', 'Now it’s following you. Is it meant to do that?']], reward(own, 300)),
    check: (own) => g.scene([['Prof. Erdős', 'It knows the answer, and it keeps quiet so that you can find it. There is a word for a machine like that. Teacher.']], reward(own, 300)),
    bikes: (own) => g.scene([['Dex', 'It crashed. It CRASHED. I lost! Do you know how long I’ve been waiting to lose at this?'], ['Prof. Erdős', 'Four sides and a trail. You did not forget one.']], reward(own, 500)),
  };
  const reward = (own, c) => [own ? { t: `Take the ${money(c)}`, f: () => g.pay(c, 'Prof. Erdős') } : { t: 'No bounty for Show me. Fair' }];

  return {
    talk(id) {
      if (TALK[id]) return TALK[id]();
      const cls = Object.values(CLASS).find((c) => c.who === g.name(id));
      if (cls && !knows(S(), cls.id) && g.missedClass(cls.id)) {
        return g.catchUp(cls.id);
      }
      if (LINES[id]) return g.scene([[g.name(id), LINES[id](S())]], cls && knows(S(), cls.id) ? [{ t: 'Okay' }, { t: 'Explain it again', alt: 1, f: () => g.explainIdea({ science: 'compare', english: 'choose', history: 'logic' }[cls.id]) }] : null);
      return kid(id);
    },
    after: (id) => AFTER[id](!S().ws[id].shown),
    afterQuiz,
  };
}

/* ---------- Thursday's quiz ---------- */
export const QUIZ = [
  { ask: '40 eggs, and the cartons hold 12. How many are left over?', options: ['3', '4', '28'], right: 1, why: 'Three cartons use up 36, and that leaves 4.' },
  { ask: 'The cartons hold 12. Which of these can never be the number left over?', options: ['0', '11', '12'], right: 2, why: '12 left over would fill another carton.' },
  { ask: 'The mop bot is on square 39 and its rule says “x mod 39, then + 1”. Where does it go?', options: ['Square 1', 'Square 39', 'Square 40'], right: 0, why: '39 mod 39 is 0, and one more is 1. In the hatch, out the other side.' },
];
export const quizVerdict = (n) => ['None out of three. We’ll fix that. Come and find me, I mean it.', 'One out of three. You were moving fast.', 'Two out of three. Look at the one you missed. It’s the interesting one.', 'Three out of three, with no machine. So you do know how yours works.'][n];

/* ---------- lunch, if they go ---------- */
export const LUNCH = {
  1: [['Milo', 'If you had one machine that did your homework, what would you do with the time?'], ['Milo', 'I’d sleep. Is that sad? I think I’d just sleep.']],
  2: [['Rosa', 'My sister says when she was here you could just play that game in the library. She says a kid from the class of ’87 used to brag about his score.'], ['Milo', 'Who brags about a score on a game you can’t lose?']],
  3: [['Milo', 'So Brock’s using your checker, and he said “it’s wrong”. And then he said “no. I’m wrong.” Out loud. In the cafeteria.']],
  4: [['Milo', 'What happens on Monday, if it works?'], ['Milo', 'I kind of want to make one where you’re the juice machine.']],
};

/** What the evening card says about the day. */
export function evening(S) {
  const t = T(S), d = t.deal;
  return { 1: d.eggs === 'sold' ? 'By dinner, Brock has sold your page 112 to four people.' : d.eggs === 'taught' ? 'At 9:40 Brock texts you a photo. It’s a drawing of 29 eggs. He got it right.' : 'You go to bed with your own homework done, and nobody else’s.',
    2: d.lab === 'sold' ? 'Theo texts: “lab sheet handed in!! didn’t even read it!!”' : d.lab === 'taught' ? 'Theo texts: “0 OR COLDER. it’s the OR.”' : 'Theo texts you a photo of his hand.',
    3: 'Dex texts: “truck’s real. there’s a parking cone.”' }[S.day] || '';
}
