// Somebody's homework, shown where the map usually is while you write the rule
// for it. Twenty problems, answered by whatever the rule says right now.
import { generateInputs } from '../forge/check/generate.js';
import { esc } from '../forge/ui/icons.js';

export function createWorksheet(el) {
  let m = null, rows = [];
  function show(machine) {
    m = machine; rows = generateInputs(m, 20, 7);
    el.innerHTML = `<h3>${esc(m.hw)}</h3><ol>${rows.map((r) => `<li><span>${esc(m.row(r))}</span><b></b></li>`).join('')}</ol>`;
    el.scrollTop = 0; el.hidden = false;
  }
  /** Fill in every answer, with the pencil on row i. */
  function mark(i, answer) {
    el.querySelectorAll('li').forEach((li, k) => {
      const r = answer(rows[k]), right = m.answer(...rows[k]), b = li.lastElementChild;
      const ok = r.value === right, judge = typeof right === 'boolean' && m.id === 'check';
      b.textContent = r.hole || r.error ? '' : judge ? (r.value ? '✓' : '✗') : typeof r.value === 'boolean' ? (r.value ? 'yes' : 'no') : String(r.value);
      li.className = (k === i ? 'at ' : '') + (r.hole || r.error ? '' : ok ? 'ok' : 'bad');
      if (k === i) {
        const top = li.offsetTop - el.clientHeight / 2 + 20;
        el.scrollTo({ top, behavior: 'smooth' });
      }
    });
  }
  return { show, mark, rows: () => rows, hide() { el.hidden = true; } };
}
