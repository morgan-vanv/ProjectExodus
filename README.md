# Project Exodus

**Tidefall** is a playable prototype of an incremental-inspired colony game on a hex island. You start with nothing: fell a forest, raise a habitat, and build a colony whose sites are worth more for what they touch. The world warms only because of what you build and burn, and the sea you raise takes the island tile by tile. The colony runs until everyone is dead or you launch the ship.

Play it at the GitHub Pages URL for this repository. `Tidefall.html` at the same address is the whole game in one file, for passing around.

## Working on it

```
npm install
npm run build     # writes dist/index.html and dist/Tidefall.html
npm test          # the rules test
npm run check     # every browser check in headless Chrome (needs Playwright and Chrome; see tools/shot.mjs)
npm run format    # format the source with Prettier (140 columns)
node tools/fuzz.js  # seeded random play on every map; same fingerprints before and after a refactor mean the same game
```

Pushing to `main` runs the rules test, then builds and deploys `dist/` to GitHub Pages.

## Branches

- `main` is the live game and is protected: changes arrive by pull request.
- `morgan-cooking` and `charles-cooking` are personal test branches. Each is built beside the live game, at `/morgan/` and `/charles/` on the same site, and keeps its own saves. A push to either refreshes its build.
- Working branches are deleted when their pull request is merged.

## Layout

- `src/sim.js` holds every rule. It never touches the page, so it runs under Node for tests. It exposes one global, `Sim`.
- `src/view.js` draws the island with three.js and runs the interface.
- `src/page.html` is the markup and styles. `build.js` splices the two scripts into it.
- `tools/` has the rules test (`smoke.js`), the fuzzer, and browser checks (`check-*.mjs`, run by `shot.mjs`).
- `tools/bot.js` holds two scripted players. They predate most of the current rules and are not a guide to balance.
- `docs/design.md` is the design as it stands.

The long-term home for the game is probably Godot. This prototype is for finding out what is fun.
