// Static types. Because chains run left to right, the type at any cursor
// position is known from what's to its left; that is what drives the menus.
import { OPS, stepOut } from './ops.js';

export function letType(sheet, prog, name, root) {
  const i = prog.lets.findIndex((l) => l.name === name);
  return i < 0 || i >= root ? null : chainType(sheet, prog, prog.lets[i].body, i);
}

export function headType(sheet, prog, h, root) {
  switch (h.k) {
    case 'hole': return null;
    case 'num': case 'field': return 'Int';
    case 'str': return 'Text';
    case 'bool': return 'Bool';
    case 'rec': return 'Fraction';
    case 'var': {
      const p = sheet.params.find((x) => x[0] === h.v);
      return p ? p[1] : letType(sheet, prog, h.v, root);
    }
  }
}

/** Type of the value just left of cursor position n in a chain. */
export function typeAt(sheet, prog, ch, n, root) {
  let t = headType(sheet, prog, ch.head, root);
  for (let i = 0; i < n - 1; i++) t = stepOut(ch.steps[i]);
  return t;
}

export const chainType = (sheet, prog, ch, root) => typeAt(sheet, prog, ch, ch.steps.length + 1, root);

/** The type a chain's slot needs, or null when anything goes (a let body). */
export function expectedType(sheet, info) {
  const p = info.par;
  if (p.k === 'main') return sheet.ret;
  if (p.k === 'let') return null;
  if (p.k === 'arg') return OPS[p.ch.steps[p.i].op].arg;
  if (p.k === 'br') return p.ch.steps[p.i].t;
  return 'Int'; // rec fields
}

/** Does step i of a chain get the input type it needs? */
export function stepFits(sheet, prog, ch, i, root) {
  const t = typeAt(sheet, prog, ch, i + 1, root);
  return !t || OPS[ch.steps[i].op].in === t;
}
