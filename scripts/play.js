// Play the story without a browser.
//   npm run play              every style, one line each, and anything that looks wrong
//   npm run play -- teacher   the full transcript for one style
//   npm run play -- teacher 7 the same, with a different random seed
import { play, STYLES, minutes, curriculum } from './sim.js';

const [style, seed = 1] = process.argv.slice(2);
if (style && !STYLES[style]) { console.error(`Styles: ${Object.entries(STYLES).map(([k, s]) => `${k} (${s.about})`).join(', ')}`); process.exit(1); }
const runs = (style ? [style] : Object.keys(STYLES)).map((s) => play(s, +seed));
if (style) console.log(runs[0].transcript + '\n');
for (const r of runs) {
  console.log(`${r.style.padEnd(9)} ${r.about}`);
  console.log(`          ${r.days.map((d) => `${d.name.slice(0, 3)} ~${minutes(d)} min, ${d.words} words`).join(' | ')}`);
  console.log(`          most reading in one go: ${Math.max(...r.days.map((d) => d.longest))} words. Names: ${r.signed.length}. Left over: ${r.coins}¢${r.lent ? `, after borrowing ${r.lent}¢` : ''}. School’s out at ${r.days.map((d) => d.end).filter(Boolean).join(', ')}`);
  for (const p of [...r.problems, ...(r.style === 'refuser' ? [] : curriculum(r))]) console.log(`          ✗ ${p}`);
}
if (runs.some((r) => r.problems.length)) process.exitCode = 1;
