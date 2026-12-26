// Playing Light Bikes full screen on the library computer, with the boss key.
import { newRound, step, drive, turn, draw, drawHomework } from './bikes.js';

const $ = (s) => document.querySelector(s);
const TICK = 130, WARN = 3200;

/** host: rule(x, y, size, cell), onCaught(), visitors(): does Mrs. Pell still come by? */
export function createArcade(host) {
  const root = $('#arcade'), cv = $('#arcv'), c = cv.getContext('2d');
  let on = false, them = 'Them', onRound = null, g, score, state, hidden, last = 0, pell, swipe = null, w = 0, h = 0;

  const msg = (t) => { $('#armsg').textContent = t; $('#armsg').hidden = !t; };
  const nextVisit = () => ({ k: 'away', left: 9000 + Math.random() * 9000 });
  function ready(text) { g = newRound(); state = 'ready'; msg(text); }

  /** rival: who the blue bike is. onRound('won' | 'lost' | 'tie'): play one round for real, then close. */
  function open({ rival = 'Them', onRound: then = null } = {}) {
    them = rival; onRound = then;
    $('#arclose').hidden = $('#arboss').hidden = !!then;
    on = true; hidden = false; score = [0, 0]; pell = nextVisit();
    root.hidden = false; root.classList.remove('hw');
    ready('Swipe or press an arrow key to start. You’re red.');
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function close() { on = false; root.hidden = true; }

  function boss() {
    hidden = !hidden;
    root.classList.toggle('hw', hidden);
    $('#arboss').textContent = hidden ? 'Back to the game' : 'Boss key';
    msg(hidden ? '' : state === 'ready' ? 'Swipe or press an arrow key to go.' : '');
  }

  function steer(dir) {
    if (hidden) return;
    if (state === 'over' && $('#arclose').hidden) return;
    if (state === 'over') { ready(''); }
    if (state === 'ready') { state = 'go'; msg(''); }
    turn(g.bikes[0], dir);
  }

  function endRound() {
    state = 'over';
    const o = g.over;
    if (o.k === 'lost') msg(`${o.loser === 1 ? 'You' : 'The other bike'} drove off the screen to (${o.x}, ${o.y}), and your crash rule didn’t stop it.`);
    else if (onRound) { msg(o.k === 'tie' ? 'You both crashed.' : o.loser === 1 ? 'You crashed.' : `${them} crashes!`); const then = onRound; onRound = null; setTimeout(() => { close(); then(o.k === 'tie' ? 'tie' : o.loser === 1 ? 'lost' : 'won'); }, 1800); }
    else if (o.k === 'tie') msg('You both crashed. Swipe to go again.');
    else { score[o.loser === 1 ? 1 : 0]++; msg(o.loser === 1 ? 'You crashed. Swipe to go again.' : 'You win the round! Swipe to go again.'); }
  }

  // Mrs. Pell wanders over now and then. Only the picture has to change.
  function librarian(dt) {
    if (!host.visitors() || onRound) return;
    if (state !== 'go' && pell.k === 'away') return;
    pell.left -= dt;
    if (pell.left > 0) return;
    if (pell.k === 'away') pell = { k: 'coming', left: WARN };
    else if (pell.k === 'coming') {
      if (hidden) { pell = { k: 'here', left: 2600 }; return; }
      pell = nextVisit();
      ready('“That is not a worksheet.” She writes you up. Swipe to start over.');
      host.onCaught();
    } else pell = nextVisit();
  }

  function frame(now) {
    if (!on) return;
    requestAnimationFrame(frame);
    const d = Math.min(2, devicePixelRatio || 1);
    if (w !== cv.clientWidth || h !== cv.clientHeight || cv.width !== Math.round(w * d)) {
      w = cv.clientWidth; h = cv.clientHeight; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    }
    const dt = Math.min(200, now - (frame.t || now)); frame.t = now;
    librarian(dt);
    if (state === 'go' && !hidden && now - last >= TICK) {
      last = now;
      drive(g, g.bikes[1]);
      step(g, host.rule);
      if (g.over) endRound();
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    (hidden ? drawHomework : draw)(c, g, w, h);
    $('#arscore').textContent = `You ${score[0]} · ${them} ${score[1]}`;
    const warn = pell.k === 'coming' ? 'Mrs. Pell is coming over!' : pell.k === 'here' ? '“Lovely graph. Carry on.”' : '';
    $('#arpell').hidden = !warn; $('#arpell').textContent = warn;
  }

  const KEYS = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
  document.addEventListener('keydown', (e) => {
    if (!on) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (!$('#arclose').hidden) close(); }
    else if (k === 'b' && !$('#arboss').hidden) boss();
    else if (KEYS[k]) { e.preventDefault(); if (!e.repeat) steer(KEYS[k]); }
  });
  cv.addEventListener('pointerdown', (e) => { swipe = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } });
  cv.addEventListener('pointermove', (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.hypot(dx, dy) < 22) return;
    swipe = { x: e.clientX, y: e.clientY };
    steer(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { swipe = null; });
  $('#arboss').addEventListener('click', boss);
  $('#arclose').addEventListener('click', close);
  return { open, close, isOpen: () => on };
}
