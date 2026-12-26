// The whole story, played by code. See scripts/sim.js, and `npm run play`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play, curriculum, buildFromMenus, STYLES } from '../scripts/sim.js';
import { MACHINES } from '../js/machines.js';
import { passes } from '../js/panel.js';
import { steps, NPCS, zoneAt, M } from '../js/world.js';

for (const s of Object.keys(STYLES)) {
  test(`somebody who ${STYLES[s].about} can finish the story`, () => {
    const r = play(s);
    assert.ok(r.over);
    assert.deepEqual(r.problems, []);
  });
}
test('pressing buttons at random never gets anyone stuck', () => {
  for (let seed = 1; seed <= 200; seed++) { const r = play('wanderer', seed); assert.deepEqual([seed, r.over, r.problems], [seed, true, []]); }
});
test('every class teaches something a player already needs, and they use it next', () => assert.deepEqual(curriculum(play('teacher')), []));
for (const m of MACHINES) {
  test(`${m.name}: the editor’s menus lead to an answer`, () => assert.ok(passes(m, buildFromMenus(m).prog)));
}
test('you can walk to everybody, every desk and the computer', () => {
  const from = { x: 21, y: 24 }, near = (q) => (x, y) => Math.abs(x - q.x) <= 2 && Math.abs(y - q.y) <= 2 && zoneAt(x, y).k === zoneAt(q.x, q.y).k;
  for (const n of NPCS) assert.ok(steps(from, near(n)).n < 200, n.name);
  assert.ok(steps(from, (x, y) => (M[y] || [])[x + 1] === 'C').n < 200);
  for (const z of ['math', 'english', 'science', 'history']) assert.ok(steps(from, (x, y) => (M[y - 1] || [])[x] === 'd' && zoneAt(x, y).k === z).n < 200, z);
});
