// Running programs.
import { OPS, RunError } from './ops.js';
import { typeOf, equal, sameRatio } from './values.js';

/** Thrown when evaluation reaches an unfilled hole. */
export class HoleError extends Error {}

/**
 * Names in scope for one run: the sheet's inputs plus the program's lets.
 * Lets are lazy and memoised. If `trace` is given, every chain, step and let
 * records its value there by id (branches record which way they went as id+'b').
 */
export function makeEnv(sheet, prog, inputs, trace) {
  const env = {}, memo = {};
  sheet.params.forEach(([p], i) => { env[p] = () => inputs[i]; });
  prog.lets.forEach((l) => {
    env[l.name] = () => {
      if (!(l.name in memo)) {
        memo[l.name] = evalChain(l.body, env, trace);
        if (trace) trace[l.id] = memo[l.name];
      }
      return memo[l.name];
    };
  });
  return env;
}

function evalHead(h, env, trace) {
  switch (h.k) {
    case 'hole': throw new HoleError();
    case 'num': case 'str': case 'bool': return h.v;
    case 'var':
      if (!env[h.v]) throw new RunError(`there’s no ${h.v} yet`);
      return env[h.v]();
    case 'field': return env[h.v]()[h.f];
    case 'rec': {
      const top = evalChain(h.top, env, trace), bottom = evalChain(h.bottom, env, trace);
      if (bottom === 0) throw new RunError('0 can’t go on the bottom');
      return { top, bottom };
    }
  }
}

export function evalChain(ch, env, trace) {
  let v = evalHead(ch.head, env, trace);
  if (trace) trace[ch.id] = v;
  for (const s of ch.steps) {
    const op = OPS[s.op];
    if (typeOf(v) !== op.in) throw new RunError('the shapes don’t fit');
    if (s.op === 'choose') {
      const b = v ? 0 : 1;
      if (trace) trace[s.id + 'b'] = b;
      v = evalChain(s.br[b], env, trace);
    } else if (op.arg) {
      const a = evalChain(s.arg, env, trace);
      if (typeOf(a) !== op.arg) throw new RunError('the shapes don’t fit');
      v = op.f(v, a);
    } else {
      v = op.f(v);
    }
    if (trace) trace[s.id] = v;
  }
  return v;
}

/** Run the program on inputs. Returns { value } or { hole } or { error }. */
export function run(sheet, prog, inputs) {
  try {
    return { value: evalChain(prog.main, makeEnv(sheet, prog, inputs)) };
  } catch (e) {
    if (e instanceof HoleError) return { hole: true };
    if (e instanceof RunError) return { error: e.kid };
    if (e instanceof RangeError) return { error: 'that got too big' };
    throw e;
  }
}

/**
 * Grade one check. Status is:
 *   ok    right answer
 *   wait  unfinished (a hole) or the answer has the wrong type
 *   near  right fraction, not in lowest terms
 *   bad   wrong answer
 *   err   the program broke (divide by 0, ...)
 */
export function grade(sheet, prog, inputs, expected) {
  const r = run(sheet, prog, inputs);
  if (r.hole) return { s: 'wait' };
  if (r.error) return { s: 'err', m: r.error };
  const v = r.value;
  if (typeOf(v) !== sheet.ret) return { s: 'wait', m: 'wrong shape of answer', v };
  if (equal(v, expected)) return { s: 'ok', v };
  if (sameRatio(v, expected)) return { s: 'near', v };
  return { s: 'bad', v };
}

export const gradeAll = (sheet, prog) =>
  sheet.tests.map(([ins, exp]) => grade(sheet, prog, ins, exp));

/** Values of every chain/step/let for one set of inputs, for the side column. */
export function traceRun(sheet, prog, inputs) {
  const trace = {}, env = makeEnv(sheet, prog, inputs, trace);
  try { evalChain(prog.main, env, trace); } catch { /* partial trace is fine */ }
  prog.lets.forEach((l) => { try { env[l.name](); } catch { /* unfinished let */ } });
  return trace;
}
