// Runtime values. Int is a JS number, Bool a boolean, Text a string,
// Fraction a record { top, bottom }.

export const TYPES = ['Int', 'Bool', 'Text', 'Fraction'];

/** Plain-words description of each type, for hints. */
export const TYPE_WORDS = {
  Int: 'a number',
  Bool: 'true or false',
  Text: 'some words',
  Fraction: 'a fraction',
};

export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function simplify(q) {
  const g = gcd(q.top, q.bottom) || 1;
  let top = q.top / g, bottom = q.bottom / g;
  if (bottom < 0) { top = -top; bottom = -bottom; }
  return { top, bottom };
}

export const fraction = (top, bottom) => ({ top, bottom });

/** The type of a runtime value. */
export function typeOf(v) {
  if (typeof v === 'number') return 'Int';
  if (typeof v === 'boolean') return 'Bool';
  if (typeof v === 'string') return 'Text';
  return 'Fraction';
}

export function format(v) {
  if (typeof v === 'string') return `"${v}"`;
  if (v && typeof v === 'object') return `${v.top}/${v.bottom}`;
  return String(v);
}

export function equal(a, b) {
  if (b && typeof b === 'object') return !!a && a.top === b.top && a.bottom === b.bottom;
  return a === b;
}

/** Same fraction value but not in the same terms (6/8 vs 3/4). */
export function sameRatio(a, b) {
  return !!a && !!b && typeof a === 'object' && typeof b === 'object' &&
    a.top * b.bottom === b.top * a.bottom;
}
