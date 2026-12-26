// The program tree.
//
// A program is some `let` lines followed by a main chain:
//   { lets: [{ id, name, body: Chain }], main: Chain }
// A chain is a starting value (its head) followed by steps, run strictly
// left to right like a calculator tape:
//   Chain = { id, head: Head, steps: Step[] }
//   Head  = hole | num | str | bool | var | field (a.top) | rec ({ top, bottom })
//   Step  = { id, op, arg?: Chain }  or  { id, op: 'choose', t, br: [then, else] }
//
// A cursor is { c: chainId, at }: at = 0 sits in the head hole, at = 1 is just
// after the head, and at = n + 1 is just after step n.
import { OPS } from './ops.js';

let counter = 0;
export const uid = () => 'i' + (++counter).toString(36) + Math.random().toString(36).slice(2, 7);

// ---- builders
export const hole = () => ({ k: 'hole' });
export const num = (v) => ({ k: 'num', v });
export const ref = (v) => ({ k: 'var', v });
export const field = (v, f) => ({ k: 'field', v, f });
export const str = (v) => ({ k: 'str', v });
export const bool = (v) => ({ k: 'bool', v });
export const chain = (head, ...steps) => ({ id: uid(), head, steps });
const asChain = (x) => (x.head ? x : chain(x));
export const step = (op, arg) => {
  const s = { id: uid(), op };
  if (arg) s.arg = asChain(arg);
  return s;
};
export const choose = (t, a, b) => ({ id: uid(), op: 'choose', t, br: [asChain(a), asChain(b)] });
export const rec = (top, bottom) => ({ k: 'rec', top: asChain(top), bottom: asChain(bottom) });
export const letLine = (name, body) => ({ id: uid(), name, body });
export const program = (main, ...lets) => ({ lets, main });

/** A fresh empty step for op, with holes for its argument or branches. */
export function emptyStep(op, t) {
  const s = { id: uid(), op };
  if (OPS[op].arg) s.arg = chain(hole());
  if (op === 'choose') { s.t = t; s.br = [chain(hole()), chain(hole())]; }
  return s;
}

/**
 * Every chain in the program, with where it sits.
 * par.k is 'let' | 'main' | 'arg' | 'br' | 'rec'; root is the index of the
 * top-level line it belongs to (lets first, then main), which decides which
 * names are in scope.
 */
export function chains(prog) {
  const out = [];
  const go = (ch, par, root) => {
    out.push({ ch, par, root });
    if (ch.head.k === 'rec') {
      go(ch.head.top, { k: 'rec', ch, w: 0 }, root);
      go(ch.head.bottom, { k: 'rec', ch, w: 1 }, root);
    }
    ch.steps.forEach((s, i) => {
      if (s.arg) go(s.arg, { k: 'arg', ch, i }, root);
      if (s.br) s.br.forEach((b, j) => go(b, { k: 'br', ch, i, w: j }, root));
    });
  };
  prog.lets.forEach((l, i) => go(l.body, { k: 'let', l }, i));
  go(prog.main, { k: 'main' }, prog.lets.length);
  return out;
}

export const findChain = (prog, id) => chains(prog).find((x) => x.ch.id === id);

/** Cursor position at the end of a chain (0 when it is still an empty hole). */
export const endAt = (ch) => (ch.head.k === 'hole' && !ch.steps.length ? 0 : ch.steps.length + 1);

/** Is the chain inside a slot whose type is fixed by its parent? */
export const isStrict = (info) => ['arg', 'br', 'rec'].includes(info.par.k);

export const usesName = (prog, name) =>
  chains(prog).some((x) => x.ch.head.k === 'var' && x.ch.head.v === name);

/** Structural key that ignores ids, for spotting copies of the same steps. */
export const shapeKey = (o) => JSON.stringify(o, (k, v) => (k === 'id' ? undefined : v));

/** Deep copy with fresh ids. */
export function reid(o) {
  if (Array.isArray(o)) return o.map(reid);
  if (o && typeof o === 'object') {
    const n = {};
    for (const k in o) n[k] = reid(o[k]);
    if ('id' in n) n.id = uid();
    return n;
  }
  return o;
}

// ---- text form, used for names, hints and help
export function headText(h) {
  switch (h.k) {
    case 'hole': return '_';
    case 'num': case 'bool': return String(h.v);
    case 'str': return `"${h.v}"`;
    case 'var': return h.v;
    case 'field': return `${h.v}.${h.f}`;
    case 'rec': return `{ top = ${chainText(h.top)}, bottom = ${chainText(h.bottom)} }`;
  }
}

export function chainText(ch, upTo = ch.steps.length, nested = false) {
  const parts = [headText(ch.head), ...ch.steps.slice(0, upTo).map((st) =>
    st.op === 'choose'
      ? `choose then ${chainText(st.br[0], undefined, true)} else ${chainText(st.br[1], undefined, true)}`
      : st.arg ? `${st.op} ${chainText(st.arg, undefined, true)}` : st.op)];
  const s = parts.join(' ');
  return nested && upTo > 0 ? `(${s})` : s;
}

export function programText(sheet, prog) {
  const sig = sheet.params.map(([p, t]) => `(${p}: ${t})`).join(' ');
  const lines = [`let ${sheet.fn} ${sig} : ${sheet.ret} =`];
  prog.lets.forEach((l) => lines.push(`  let ${l.name} = ${chainText(l.body)}`));
  lines.push(`  ${chainText(prog.main)}`);
  return lines.join('\n');
}
