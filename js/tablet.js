// The school tablet: a home screen with programs. A program is an entry in
// APPS with a name, an icon and a screen(); the screen's buttons use data-go
// for the tablet's own moves and data-m for "open this machine's code".
import { IDEAS, ideaById } from './ideas.js';
import { MACHINES } from './machines.js';
import { esc } from '../forge/ui/icons.js';

const $ = (s) => document.querySelector(s);
const svg = (d) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  sched: svg('<rect x="4" y="6" width="24" height="22" rx="3"/><path d="M4 13h24M10 3v6M22 3v6M10 19h4M18 19h4M10 24h4"/>'),
  forge: svg('<rect x="4" y="8" width="24" height="19" rx="6"/><circle cx="12" cy="17" r="2.4" fill="currentColor"/><circle cx="20" cy="17" r="2.4" fill="currentColor"/><path d="M16 8V3"/>'),
  ideas: svg('<path d="M11 22c-3-2-5-5-5-9a10 10 0 0 1 20 0c0 4-2 7-5 9v3H11zM12 29h8M13 14l3 3 3-3"/>'),
  form: svg('<path d="M7 3h13l5 5v21H7zM20 3v5h5M11 14l2 2 3-4M19 14h3M11 21l2 2 3-4M19 21h3"/>'),
  map: svg('<path d="M4 8l8-4 8 4 8-4v20l-8 4-8-4-8 4zM12 4v20M20 8v20"/>'),
  graph: svg('<path d="M5 4v23h23M5 21h6v-7h7V8h8"/>'),
};

/** host: state(), schedule(), form(), goal(), jobOpen(id), clock(), openMap(), openCode(id), playBikes(), changed(), closed() */
export function createTablet(host) {
  const root = $('#tab'), screen = $('#tabs');
  let on = false, app = 'home', idea = null, page = 0, whenDone = null;

  const learned = () => host.state().ideas, open_ = () => MACHINES.filter((m) => host.jobOpen(m.id));
  const APPS = [
    { id: 'forge', name: 'Math Forge', screen: forgeScreen, badge: () => open_().filter((m) => !host.state().fixed[m.id]).length },
    { id: 'form', name: 'Club form', screen: host.form, show: () => host.state().story.dex },
    { id: 'map', name: 'Map', run: () => { close(); host.openMap(); } },
    { id: 'sched', name: 'Schedule', screen: host.schedule },
    { id: 'ideas', name: 'Ideas', screen: ideasScreen, show: () => Object.keys(learned()).length },
    { id: 'graph', name: 'Graph Paper', run: () => { close(); host.playBikes(); }, show: () => host.state().fixed.bikes },
  ];

  function homeScreen() {
    return `<div class="apps">${APPS.filter((a) => !a.show || a.show()).map((a) => {
      const n = a.badge ? a.badge() : 0;
      return `<button type="button" class="app" data-go="app" data-v="${a.id}"><span class="ico">${ICONS[a.id]}${n ? `<i>${n}</i>` : ''}</span>${a.name}</button>`;
    }).join('')}</div>`;
  }
  function forgeScreen() {
    const s = host.state(), g = host.goal();
    const job = (m) => `<div class="prog${s.fixed[m.id] ? ' dim' : ''}"><span><b>${m.name}</b><br><span class="sm">for ${m.from} · ${s.fixed[m.id] ? 'works' : 'not finished'}</span></span><button type="button" data-m="${m.id}">Open</button></div>`;
    const todo = open_().filter((m) => !s.fixed[m.id]), old = open_().filter((m) => s.fixed[m.id]);
    return `<div class="now"><b>${esc(g.text)}</b><br>${esc(g.why)}</div>` + todo.map(job).join('') +
      (old.length ? '<h4>Finished</h4>' + old.map(job).join('') : '') + (s.keys.length > 2 ? `<h4>Your keys</h4><p>${s.keys.map(esc).join(' &nbsp;')}</p>` : '');
  }
  function ideasScreen() {
    return IDEAS.filter((i) => learned()[i.id]).map((i) =>
      `<div class="prog"><span><b>${i.title}</b><br><span class="sm">from ${i.who}</span></span><button type="button" data-go="idea" data-v="${i.id}">Open</button></div>`).join('');
  }

  function render() {
    const a = APPS.find((x) => x.id === app), it = idea && ideaById(idea);
    $('#tabtime').textContent = host.clock();
    $('#tabname').textContent = it ? it.title : a ? a.name : 'Westbrook tablet';
    root.classList.toggle('reading', !!it);
    if (it) {
      const p = it.pages[page], last = page === it.pages.length - 1;
      screen.innerHTML = `<p class="idea">${p.text}</p><div class="demo"></div>`;
      if (p.demo) p.demo(screen.querySelector('.demo'));
      $('#tabnav').innerHTML = `<button type="button" data-go="prev"${page ? '' : ' disabled'}>Back</button><span>${page + 1} of ${it.pages.length}</span>` +
        `${whenDone && !last ? '<button type="button" data-go="done">Skip</button>' : ''}<button type="button" class="pri" data-go="${last ? 'done' : 'next'}">${last ? 'Got it' : 'Next'}</button>`;
    } else {
      screen.innerHTML = a ? a.screen() : homeScreen();
      $('#tabnav').innerHTML = (app === 'home' ? '' : '<button type="button" data-go="home">Home</button>') + '<button type="button" data-go="close">Put away</button>';
    }
    screen.scrollTop = 0;
  }

  function open(which = 'home') { on = true; idea = null; whenDone = null; app = which; root.classList.add('on'); render(); }
  /** Show an idea. `then` runs when it's finished or skipped, with the tablet put away. */
  function explain(id, then = null) {
    on = true; idea = id; page = 0; whenDone = then; app = 'ideas';
    learned()[id] = 'seen';
    root.classList.add('on');
    host.changed();
    render();
    $('#tabnav .pri').focus();
  }
  function close() {
    if (!on) return;
    on = false; idea = null; whenDone = null;
    root.classList.remove('on');
    host.closed();
  }
  function go(d, v) {
    if (d === 'close') return close();
    if (d === 'home') { app = 'home'; idea = null; }
    else if (d === 'app') { const a = APPS.find((x) => x.id === v); if (a.run) return a.run(); app = v; }
    else if (d === 'idea') return explain(v);
    else if (d === 'prev') page = Math.max(0, page - 1);
    else if (d === 'next') page++;
    else if (d === 'done') {
      const f = whenDone;
      if (f) { close(); f(); return; }
      idea = null; app = 'ideas';
    }
    render();
    const f = $('#tabnav .pri'); if (f) f.focus();
  }
  root.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'), m = e.target.closest('[data-m]');
    if (g) go(g.dataset.go, g.dataset.v);
    else if (m) { close(); host.openCode(m.dataset.m); }
    else if (e.target === root && !whenDone) close();
  });
  // While the tablet is out, keys belong to it and not to the map or the editor behind it.
  window.addEventListener('keydown', (e) => {
    if (!on) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { if (whenDone) go('done'); else if (idea) go('done'); else if (app !== 'home') go('home'); else close(); }
    else if (idea && e.key === 'ArrowRight' && page < ideaById(idea).pages.length - 1) go('next');
    else if (idea && e.key === 'ArrowLeft') go('prev');
  }, true);
  return { open, explain, close, isOpen: () => on };
}
