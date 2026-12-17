# Project Exodus

**Tidefall** is a playable prototype of an incremental-inspired colony game on a hex island. You start with nothing: fell a forest, raise a habitat, and build a colony whose sites are worth more for what they touch. The world warms only because of what you build and burn, and the sea you raise takes the island tile by tile. The colony runs until everyone is dead or you launch the ship.

| | |
| --- | --- |
| **Play** | https://morgan-vanv.github.io/ProjectExodus/ |
| **One file, for passing around** | https://morgan-vanv.github.io/ProjectExodus/Tidefall.html |
| **Morgan's test build** | https://morgan-vanv.github.io/ProjectExodus/morgan/ |
| **Rendering preview** | [Play morgan-cooking-slop](https://morgan-vanv.github.io/ProjectExodus/slop/) · [Screenshots, benchmarks and roadmap](docs/rendering/README.md) |
| **Charles's test build** | https://morgan-vanv.github.io/ProjectExodus/charles/ |
| **The design as it stands** | [docs/design.md](docs/design.md) |

## Working on it

Needs Node 22. The browser checks also need Google Chrome installed.

```
npm install
npm run build     # writes dist/index.html and dist/Tidefall.html; open either in a browser
npm test          # the rules test, under Node (about 25 seconds)
npm run check:quick  # the rules test and the eight core browser checks: for while you work (about a minute on four cores)
npm run check     # every browser check, in headless Chrome (about three minutes on four cores): once before a push
npm run verify    # build, then both of the above: run it before opening a pull request
npm run format    # Prettier (140 columns); run it before committing
```

Less often:

```
npm run check -- tree card        # only the browser checks with these words in their names
node tools/shot.mjs check-tree.mjs  # one check alone, printing what it sees
npm run fuzz                      # seeded random play on every map: the same fingerprints before and after a refactor mean the same game
npm run perf                      # frame cost of a 90-site colony
npm run shot -- island colony     # full-resolution pictures into shots/; with no names, every scene in tools/scenes.mjs
```

## How changes reach the game

- `main` is the live game. Changes arrive by pull request. A pull request runs the rules test and the browser checks; merging deploys.
- `morgan-cooking` and `charles-cooking` are personal test branches. Each is built beside the live game, at `/morgan/` and `/charles/`, and keeps its own saves. A push to either refreshes its build within a few minutes, so a change can be played by both of us before it is merged.
- Working branches are deleted when their pull request is merged.

## Layout

```
src/sim.js      every rule. Never touches the page, so it runs under Node. One global, Sim.
src/ground.js   every tile's body and painted top, as two instanced meshes. One table, KINDS, describes each kind of ground.
src/view.js     draws the island with three.js and runs the interface. It shows what the rules say and decides nothing.
src/page.html   markup and styles. build.js splices the scripts into it.
tools/smoke.js  the rules test
tools/check-*.mjs   browser checks, one subject each; shot.mjs runs one, checks.mjs runs them all
tools/scenes.mjs  pictures to look at (npm run shot); every picture, the checks' too, lands in shots/
tools/fuzz.js   random play from a seed
tools/perf.mjs  a measurement, not a check
docs/design.md  the design as it stands, rewritten when rules change
.github/workflows   test.yml (pull requests), deploy.yml (main and the test builds), preview.yml (refreshes a test build)
```

The long-term home for the game is probably Godot. This prototype is for finding out what is fun.
