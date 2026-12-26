// Light Bikes. As in the QBasic original, the screen is the state: a grid of
// colours, plus a position and a direction for each bike.
//
// Whether a move is a crash is decided by `rule(x, y, size, cell)`, which is
// the player's own function. Nothing here checks for walls or trails on its
// behalf, so a rule with a gap in it lets bikes drive through the gap.
export const SIZE = 20;
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const NAMES = Object.keys(DIRS);

export function newRound() {
  const g = { size: SIZE, grid: new Array(SIZE * SIZE).fill(0), over: null, t: 0,
    bikes: [{ x: 4, y: 10, dir: 'right', c: 1 }, { x: 15, y: 9, dir: 'left', c: 2 }] };
  g.bikes.forEach((b) => { g.grid[b.y * SIZE + b.x] = b.c; });
  return g;
}
const inside = (g, x, y) => x >= 0 && y >= 0 && x < g.size && y < g.size;
/** The colour on a square. Off the screen there's nothing, so it's 0. */
export const cellAt = (g, x, y) => (inside(g, x, y) ? g.grid[y * g.size + x] : 0);

export function turn(bike, dir) {
  const [ax, ay] = DIRS[bike.dir], [bx, by] = DIRS[dir];
  if (ax + bx || ay + by) bike.dir = dir; // no U-turns
}

/** Move both bikes one square. Returns the inputs each bike's rule was called with. */
export function step(g, rule) {
  g.t++;
  const calls = [], next = g.bikes.map((b) => [b.x + DIRS[b.dir][0], b.y + DIRS[b.dir][1]]);
  const dead = g.bikes.map((b, i) => {
    const inputs = [next[i][0], next[i][1], g.size, cellAt(g, ...next[i])];
    calls.push(inputs);
    return rule(...inputs) === true;
  });
  g.bikes.forEach((b, i) => {
    if (dead[i]) return;
    [b.x, b.y] = next[i];
    if (inside(g, b.x, b.y)) g.grid[b.y * g.size + b.x] = b.c;
  });
  const lost = g.bikes.find((b) => b.x < -2 || b.y < -2 || b.x > g.size + 1 || b.y > g.size + 1);
  if (dead[0] || dead[1]) g.over = { k: dead[0] && dead[1] ? 'tie' : 'crash', loser: dead[0] ? 1 : 2 };
  else if (lost) g.over = { k: 'lost', loser: lost.c, x: lost.x, y: lost.y };
  return calls;
}

/** A driver that looks ahead and mostly picks the roomier way. */
export function drive(g, bike, rand = Math.random) {
  const [dx, dy] = DIRS[bike.dir];
  const room = (d) => {
    const [ax, ay] = DIRS[d];
    let n = 0, x = bike.x + ax, y = bike.y + ay;
    while (n < 8 && inside(g, x, y) && !cellAt(g, x, y)) { n++; x += ax; y += ay; }
    return n;
  };
  if (!inside(g, bike.x, bike.y)) return;
  const ahead = room(bike.dir);
  if (ahead > 2 && rand() > .1) return;
  if (rand() < .08) return; // now and then it isn't looking
  const sides = NAMES.filter((d) => DIRS[d][0] * dx + DIRS[d][1] * dy === 0).sort((a, b) => room(b) - room(a));
  if (room(sides[0]) > (ahead > 2 ? 3 : ahead)) bike.dir = sides[0];
}

const COLORS = ['', '#ff6b5e', '#4fd1ff'];

/** The game, drawn as a game. Leaves a margin so bikes that escape can be seen. */
export function draw(c, g, w, h) {
  const pad = 3, s = Math.min(w, h) / (g.size + pad * 2), ox = (w - s * g.size) / 2, oy = (h - s * g.size) / 2;
  c.fillStyle = '#0b1020'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#121a33'; c.fillRect(ox, oy, s * g.size, s * g.size);
  c.strokeStyle = '#1f2b52'; c.lineWidth = 1; c.beginPath();
  for (let i = 1; i < g.size; i++) { c.moveTo(ox + i * s, oy); c.lineTo(ox + i * s, oy + s * g.size); c.moveTo(ox, oy + i * s); c.lineTo(ox + s * g.size, oy + i * s); }
  c.stroke();
  c.strokeStyle = '#8fa2e8'; c.lineWidth = 2; c.strokeRect(ox, oy, s * g.size, s * g.size);
  g.grid.forEach((v, i) => {
    if (!v) return;
    c.fillStyle = COLORS[v]; c.globalAlpha = .72;
    c.fillRect(ox + (i % g.size) * s + 1, oy + Math.floor(i / g.size) * s + 1, s - 2, s - 2);
  });
  c.globalAlpha = 1;
  g.bikes.forEach((b) => {
    const x = ox + (b.x + .5) * s, y = oy + (b.y + .5) * s;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, s * .52, 0, 7); c.fill();
    c.fillStyle = COLORS[b.c]; c.beginPath(); c.arc(x, y, s * .36, 0, 7); c.fill();
  });
}

/** The same state, drawn as homework. Drawing never changes the game. */
export function drawHomework(c, g, w, h) {
  c.fillStyle = '#fdfdf8'; c.fillRect(0, 0, w, h);
  const top = 86, side = Math.max(120, Math.min(w - 48, h - top - 64)), s = side / g.size, ox = (w - side) / 2 + 8, oy = top;
  c.fillStyle = '#222'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = '600 21px "Fredoka",system-ui,sans-serif'; c.fillText('Lesson 7.3: Plotting paths', ox, 36);
  c.font = '16px "Patrick Hand",cursive'; c.fillText('Plot each path on the grid. Name: ____________', ox, 62);
  c.strokeStyle = '#cfe0ee'; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i <= g.size; i++) { c.moveTo(ox + i * s, oy); c.lineTo(ox + i * s, oy + side); c.moveTo(ox, oy + i * s); c.lineTo(ox + side, oy + i * s); }
  c.stroke();
  c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox, oy + side); c.lineTo(ox + side, oy + side); c.stroke();
  c.fillStyle = '#333'; c.font = '13px "Fredoka",system-ui,sans-serif'; c.textAlign = 'center';
  for (let i = 0; i <= g.size; i += 5) { c.fillText(i, ox + i * s, oy + side + 17); c.fillText(i, ox - 13, oy + side - i * s + 4); }
  g.grid.forEach((v, i) => {
    if (!v) return;
    const x = ox + (i % g.size + .5) * s, y = oy + (Math.floor(i / g.size) + .5) * s, r = Math.max(2, s * .22);
    c.strokeStyle = c.fillStyle = '#555'; c.lineWidth = 1.5;
    c.beginPath();
    if (v === 1) { c.arc(x, y, r, 0, 7); c.fill(); } else { c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke(); }
  });
}
