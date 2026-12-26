# Math Forge at Westbrook

The top-down school map and the Math Forge 3000 editor in one game. Machines
around the school call functions you write, and keep running on your code while
you edit it.

- `js/machines.js`: the machines (signature, checks, answer, generator) and what each class teaches
- `js/game.js`: the school map prototype, plus machines, lessons and bounties
- `js/panel.js`: the editor panel, with its window onto the map
- `js/palette.js`: the tools under the program, and what typing a key does
- `js/tablet.js`: the tablet. A program on its home screen is one entry in `APPS`
- `js/ideas.js`: the ideas characters explain. Each is a few pages with something to try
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
```

## Publish it

A push to `main` runs the tests and, if they pass, updates the site on GitHub Pages
(`.github/workflows/pages.yml`). Keep paths relative (`js/game.js`, not `/js/game.js`), because
the site lives in a subfolder.
