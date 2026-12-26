# Homework Cheater Tycoon

Four days at Westbrook High. A truck is coming on Friday for the oldest computer
in the school, and the only way to keep it is a club: fifteen dollars, five names
and one working project. The money comes from doing other people's homework, by
writing one rule that does the whole page.

It's a top-down school map joined to the Math Forge 3000 editor. The school's
machines, and the homework, run on the player's own functions while they're
being edited.

- `js/story.js`: everything anybody says, what happens on which day, and the goals, in order
- `js/engine.js`: the rules of the week (clock, classes, jobs, money), with nothing on screen
- `js/machines.js`: every program the player writes, and what each class teaches
- `js/ideas.js`: the lessons on the tablet
- `js/world.js`: the map and who stands where
- `js/game.js`: walking, drawing, and showing the engine on screen
- `js/worksheet.js`: the homework page that fills itself in
- `js/panel.js`: the editor panel, with its window onto the map
- `js/palette.js`: the tools under the program, and what typing a key does
- `js/tablet.js`: the tablet. A program on its home screen is one entry in `APPS`
- `js/bikes.js`, `js/arcade.js`: Light Bikes, its homework disguise and the boss key
- `forge/`: the code editor the game uses. It began as a copy of `editor/src`
- `test/`: the game's tests
- `editor/`: Math Forge 3000 on its own, with its worksheets. The game doesn't load it

`forge/` has moved ahead of `editor/src`. A true-or-false slot can start from a
number and compare it, so `cell ≠ 0 or (x < 0)` can be built (`editor/menu.js`,
`editor/workspace.js`, `ui/toolbox.js`), and type names can switch to plain words for
players who haven't met types yet (`ui/icons.js`, `ui/code-view.js`).

## Run it

No build step and no dependencies. Needs Node 20+.

```sh
npm start        # the game: http://localhost:3000/  the editor: http://localhost:3000/editor/
npm test         # the game's tests and the editor's
npm run play     # plays the whole story without a browser, in under a second
```

## Check the story without playing it

`npm run play` sends six simulated players through the whole story: one who sells
every answer, one who explains them, one who refuses homework, one who skips
class, one who presses Show me, and one who presses buttons at random. They use
the real rules, the real map and the editor's real menus. It prints the reading,
walking and rough minutes for each day, and flags dead ends, broken lines, walls
of text, and lessons that come before anybody needs them.

`npm run play -- teacher` prints that player's full transcript, which is the
quickest way to read a change to `story.js`. `npm test` runs all of it too.

It can't tell you whether a joke lands, whether a puzzle feels hard, or whether
something looks wrong on a phone. The minutes are a guess that leaves out thinking.

## What each part of the story teaches

| Day | Somebody wants | The player writes | New idea |
| --- | --- | --- | --- |
| Tue | Milo's 35 cents back | `change` | names for numbers you don't know yet |
| Tue | Brock's page 112, twenty egg problems | `left` | `mod`, and one rule for a whole page |
| Tue | The mop bot off square 39 | `nextX` | the same `mod`, going round in a loop |
| Wed | Theo's lab sheet | `state` | true and false, types, `choose` |
| Wed | Sam off fetching duty | `follow` | choosing between numbers, and doing nothing |
| Thu | Ms. Ortiz: a machine that marks but doesn't tell | `right` | checking an answer instead of giving it |
| Thu | Ana's town charter | `canVote` | `or` and `and`, and why order matters |
| Fri | Dex: a game somebody can lose | `crashed` | all of it, on a grid of numbers |

When adding to it: somebody wants something before any code shows up, and the
class comes after the job it helps with.

## Publish it

GitHub Pages serves the `main` branch from its root folder, so a push to `main`
updates the site. Keep paths relative (`js/game.js`, not `/js/game.js`), because
the site lives in a subfolder.
