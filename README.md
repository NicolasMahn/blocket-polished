<img src="assets/icon.svg" width="64" height="64" alt="">

# Blocket

Dodge the falling blocks for as long as you can. This is [my first Python project](https://github.com/NicolasMahn/Blocket) from 2020, made to run in the browser. It looks and plays the same.

What a browser needed on top:

- On a touch screen, hold the left or right half of the field to steer.
- "Exit" leads to [all my games](https://games.nicolas-mahn.de), because a page cannot close itself.
- Highscores stay in the browser. The list starts with the one the original comes with.

## Working on it

```sh
npm install
npm run dev
npm run check      # types, lint, formatting
npm test           # the rules, step by step against the original
npm run test:e2e   # the built game in a phone-sized browser
```

Every pull request gets a comment with the changed lines that no test reached, in the rules and on the screen. It does not block a merge, and a line that was reached is not proven right. To see it before pushing, with [uv](https://docs.astral.sh/uv/):

```sh
npm run coverage unit
npm run coverage browsers
uvx diff-cover coverage/*/lcov.info --compare-branch origin/main
```

ESLint also refuses functions with more than 20 branches.

Every merge to `main` goes live once its checks have passed. `gh workflow run CI --ref <branch>` puts a branch live to try it there, until the next merge.

`src/game` holds the rules and knows nothing about the screen. `src/game/tests/original.json` was recorded from `Blocket.py`: twelve rounds with fixed dice. The rules have to repeat them exactly, so a change to how the game feels shows up there first.
