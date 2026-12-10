# Project Exodus

**Tidefall** is a playable prototype: land on a quiet island, build a colony, and grow it into an industrial power before the sea you raised takes it. There is no way off: the score is how far you got. Nothing is wrong with the island until you industrialise. How hard you push is up to you.

Play it at the GitHub Pages URL for this repository. `Tidefall.html` at the same address is the whole game in one file, for passing around.

## Working on it

```
npm install
npm run build     # writes dist/index.html and dist/Tidefall.html
npm test          # rules smoke test
npm run bots      # two scripted play styles on seven islands, for balance (MAP=archipelago etc. picks the map)
```

Pushing to `main` builds and deploys `dist/` to GitHub Pages.

## Layout

- `src/sim.js` holds every rule. It never touches the page, so it runs under Node for bots and tests. It exposes one global, `Sim`.
- `src/view.js` draws the island with three.js and runs the interface.
- `src/page.html` is the markup and styles. `build.js` splices the two scripts into it.
- `tools/` has the bots, the smoke test, and browser checks (`shot.mjs` drives headless Chrome through Playwright; its paths are set up for the machine it was written on).
- `docs/design.md` is the design as it stands.

The long-term home for the game is probably Godot. This prototype is for finding out what is fun.
