# Math Forge 3000

A code editor for kids where you never type code. You start from a value and
add steps one at a time, left to right, like a calculator tape (or F#'s `|>`).
Because the type of what you've built so far is always known, the toolbox only
offers steps that fit, so every program is well typed by construction.

Each worksheet is a function with a signature (`let perimeter (length: Int) (width: Int) : Int =`).
Your program is graded two ways:

- **Hand-picked checks** along the bottom. Tap one to trace it: every line shows
  its running value for that check.
- **Generated checks**: the program is also run on ~200 random inputs and
  compared with the sheet's reference answer. If one fails, it shows up as a
  "Found one" check you can tap and trace like any other.

This is the editor for the planned Lockdown Arcade Tycoon game, where players
model games as data types and rules as functions, and test their ideas against
lots of generated situations.

## Run it

No dependencies. Needs Node 20+.

```sh
npm start        # then open http://localhost:3000/editor/
npm test         # unit tests (node:test)
```

Any static file server works too (`python3 -m http.server`); browsers just
won't load ES modules straight from `file://`.

## Layout

```
index.html, styles.css    the page (ported from the "Homework machine editor 2" prototype)
src/lang/                 the language: values, operators, program tree, types, evaluator
src/editor/               editing (fill a hole, add a step, backspace, Name it, undo) and the menu logic
src/check/generate.js     seeded random inputs and generated checks
src/sheets.js             the worksheets: signature, checks, reference answer, generator, model solution
src/ui/                   drawing the program, the toolbox, and wiring up taps and keys
test/                     unit tests
```

## The language so far

- Types: `Int`, `Bool`, `Text`, `Fraction` (a record `{ top, bottom }`).
- A chain is a starting value then steps: `n mod 10 ≥ 5 choose then … else …`.
  Steps run strictly left to right, with no precedence.
- `let` names a chain. **Name it** folds everything left of the cursor into a
  `let` and swaps other copies of the same steps for the name.
- `choose` is `if`: a match on a `Bool`, with a then and an else branch.

Next up, per the game design: user-defined records and unions, with `match`,
so players can describe a game's State and write Step rules over it.

## Adding a worksheet

Add an entry to `SHEETS` in `src/sheets.js`. `tools` controls which keys the
toolbox shows; `answer` and `gen` power the generated checks; `solution` is
what **Show me** fills in. The tests check every sheet's solution against both
its hand-picked and generated checks.
