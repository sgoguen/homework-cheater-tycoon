// What the toolbox offers at the cursor. Because the program flows left to
// right, the type of what's been built so far decides the menu, so every
// choice on it fits. This file is pure data; ui/toolbox.js draws it.
import { OPS, GROUPS } from '../lang/ops.js';
import { findChain, isStrict, chainText } from '../lang/ast.js';
import { chainType, typeAt, expectedType } from '../lang/typing.js';

/** Inputs and earlier lets that fit type E (any type when E is null). */
export function inputsFor(sheet, prog, info, E) {
  const out = [], fits = (t) => !E || t === E;
  sheet.params.forEach(([p, t]) => {
    if (fits(t)) out.push({ a: 'var', v: p, t });
    if (t === 'Fraction' && fits('Int')) ['top', 'bottom'].forEach((f) => out.push({ a: 'field', v: p, f, t: 'Int' }));
  });
  prog.lets.slice(0, info.root).forEach((l, i) => {
    const t = chainType(sheet, prog, l.body, i);
    if (t && fits(t)) out.push({ a: 'var', v: l.name, t });
  });
  return out;
}

/**
 * The menu at the cursor.
 * kind 'start': filling a hole; lists what can start a chain.
 * kind 'next':  after a value; lists steps grouped like the toolbox keys.
 */
export function menuAt(sheet, prog, cur) {
  const info = findChain(prog, cur.c);
  if (cur.at === 0) {
    const strict = isStrict(info), E = strict ? expectedType(sheet, info) : null;
    return {
      kind: 'start', info, strict, expected: E,
      inputs: inputsFor(sheet, prog, info, E),
      // A true-or-false slot can also start from a number and compare it.
      // So can a then or an else that answers with words, if it asks another question first.
      compare: strict && (E === 'Bool' || (E === 'Text' && info.par.k === 'br')) && sheet.tools.some((id) => OPS[id] && OPS[id].group === 'cmp')
        ? inputsFor(sheet, prog, info, 'Int') : [],
      numbers: !E || E === 'Int',
      words: sheet.words && (!E || E === 'Text') ? sheet.words : null,
      bools: sheet.tools.includes('bool') && (!E || E === 'Bool'),
      record: sheet.tools.includes('rec') && (!E || E === 'Fraction'),
      canName: info.par.k === 'main',
    };
  }
  const ch = info.ch, at = cur.at, type = typeAt(sheet, prog, ch, at, info.root);
  const middle = at < ch.steps.length + 1, E = expectedType(sheet, info);
  // In the middle of a chain a new step must keep the type, so the steps
  // after it still fit.
  const ops = sheet.tools.filter((id) => OPS[id] && id !== 'choose' && OPS[id].in === type && (!middle || OPS[id].out === type));
  const chooseTypes = [...new Set([E || sheet.ret, 'Int', sheet.ret, ...(sheet.words ? ['Text'] : [])])];
  const groups = [];
  for (const [g, label] of GROUPS) {
    let keys = ops.filter((id) => OPS[id].group === g).map((op) => ({ op }));
    if (g === 'choose' && sheet.tools.includes('choose') && type === 'Bool' && !middle)
      keys = (E ? [E] : chooseTypes).map((t) => ({ op: 'choose', t }));
    if (keys.length) groups.push({ g, label, keys });
  }
  return {
    kind: 'next', info, type, middle, expected: E, groups,
    nameable: at >= 2 || ch.head.k === 'rec' ? chainText(ch, at - 1) : null,
    canBackOut: isStrict(info),
  };
}
