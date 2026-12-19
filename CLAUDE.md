# Tidefall (repo: ProjectExodus): working notes for Claude

Read this first, then `docs/design.md` (what the game is and every rule) and `docs/decisions.md` (what was settled or cut, and why). Open work is in GitHub issues.

## What this is

An incremental-inspired colony game on a hex island; the warming is the player's own doing. This repo is the HTML/JS prototype (three.js r128). The long-term engine is probably Godot, so rules stay in `src/sim.js`, free of the page. Morgan (`morgan-vanv`) and Charles (`CharlesDeda`) work on it.

## How Morgan works

- **A clear ask: build it. An open one ("pitch me", "plan", "thoughts", "audit", "triage"): come back with a plan, build after he agrees.** A plan ends with the questions that need his answer, numbered.
- Push back when a note is wrong or costs more than it gives. He asks for it.
- A bug or a mistake of ours that reached players gets said plainly, with how long it was live.
- **Never say a build is live without reading the served page.** After a push, wait for the Pages deploy, load `https://morgan-vanv.github.io/ProjectExodus/morgan/?v=<sha>` and read the tab title: `[morgan-cooking <sha>] Tidefall`.

## Branches and pull requests

This repo is the demo: it is here to prototype fast, make playtesting easy and find the shape of the game. The real game will probably be built in Godot, with the full process. So the process here stays light, except at `main`.

- **Cooking branches are for trying things.** `morgan-cooking` (preview at `/ProjectExodus/morgan/`) is Morgan's and `charles-cooking` (at `/charles/`) is Charles's. Each pushes there freely, with no review, and plays the other's preview.
- **`main` is the version both agree on** (the live game at `/ProjectExodus/`). Once both have tried something and agree on it, its author opens a pull request from their cooking branch into `main`, and the other reviews it. `main` is protected: one approving review.
- **Never push to, merge into or rewrite the other person's cooking branch.** Claude sessions working for Morgan stay off `charles-cooking`.
- **Pull requests into `main` stay small**: one agreed feature or fix each, naming the issue it closes (`Closes #n`). The description says what changed for a player, what to look at, and what was verified.
- **Admin merges** past the review are for setting up the repo and tooling, and only when Morgan says to.
- `morgan-cooking-slop` is a rendering experiment by another session. Do not take more from it until the tile rework there is finished.
- Open and held work lives in **GitHub issues** (labels: `balance`, `tooling`, `held`, and GitHub's own). Something found and not fixed becomes an issue, not a line in a chat.

## Commands

```
npm run build        # dist/index.html and dist/Tidefall.html
npm test             # the rules, then the fingerprints, under Node: about 40 s; ends "fingerprints: 12 games play the same"
npm run check:quick  # rules + eight core browser checks: about 1 min on 4 cores. Use this while working
npm run check        # every browser check: about 4.5 min on 4 cores, longer on 2. Once before a push (SHOTS=1 saves the pictures)
node tools/shot.mjs check-x.mjs   # one check, printing what it sees
npm run format       # Prettier, 140 columns. Before committing
npm run perf         # frame cost of a 90-site colony
npm run shot -- island      # a full-resolution picture into shots/ (scenes in tools/scenes.mjs; a check's name runs that check)
node tools/fuzz.js 2 4            # seeded random play; same fingerprints = same game
npm run fingerprints # rewrite tools/fingerprints.txt after a rule change made on purpose
```

Under Node: `require('./src/sim.js'); const S = Sim; const st = S.create(seed, map); S.settle(st)`.
In the page: `window.__tidefall` has `st`, `S`, `settle()`, `look()`, `select(t)`, `setTool(ty)`, `screen(t)`, `perf(reset)`, `frames`.

## Traps we have already fallen into

- `npm run check` outlasts a ten-minute command limit. Run it in the background, write to a log, and read the log. Do not wrap it in `timeout`: that kills the re-runs and reports false failures.
- Prettier reformats `tools/` too. A scripted exact-string edit to a check file made before formatting will miss after it.
- Number keys 1 to 3 are game speed. Tray tabs are on their first letters.
- Checks play a fixed, calm island (`TIDEFALL_SEED` from the check's name, `TIDEFALL_CALM`). A check brings on the events it needs with `S.devEvent`. Wait for the thing expected (the helpers in `tools/wait.mjs`), not for a length of time; a fixed wait is only for outlasting a timer on purpose, with a comment saying which.
- The checks have no graphics card. Script, style and layout cost can be compared there; shader cost cannot. Dev mode's readout (type "uganda") is the measure on a real machine.
- When merging, look for duplicate keys in the big tables (`TECH`, `DEFS`): the later one wins silently. It cost us four hours of wrong card text once.
- Every screenshot lands in `shots/` (ignored by git): `tools/shot.mjs` sends a check's `p.screenshot({ path: 'x.png' })` there. A picture worth taking again is a scene in `tools/scenes.mjs`; a one-off capture script is `tools/zz-*.mjs`, deleted before committing.
- Any change to how the game plays changes `tools/fingerprints.txt`, and `npm test` fails until `npm run fingerprints` is run and the file committed. Two branches that both change rules conflict there, or merge clean and leave it stale: after a merge, run `npm run fingerprints` again.
- A 403 from `accounts.google.com` in check output is noise.
- A check that only `console.log`s what it sees passes whatever the page does. Nine did until 19 Dec. Every check asserts with `expect`.
- GitHub's runner shows four cores but has two real ones: more than one lane there is no faster and makes checks time out. CI runs one.
- A rule the page calls that changes the run must be named in `ACTS` in `src/tape.js`, or a replayed tape drifts from the run it recorded. The rules test's tape block and `check-tape` catch a drift; a check that writes to `st` directly makes its own tape drift, so `check-tape` changes the run only through rules.
- A save must keep every fact about a tile (`serialize` lists them). The rules test fails on one that comes back different.

## Code standards

- `src/sim.js` decides; `src/view.js` draws and never decides. A card reads its figures from the rules.
- One source of truth: what a site is lives in its `DEFS` entry; costs are derived from tables (`ERA_KNOW`, `ERA_GOODS`, `upExtra`), not typed per item.
- A rule change comes with a rules test in `tools/smoke.js`; an interface change with a browser check that asserts something.
- Write to the page only what changed (`put`, `move`). `check-budget` holds the line.
- Comments say why, in plain words.

## When work is done

1. `npm run format`, `npm run build`, `npm test`, the full `npm run check`.
2. Update `docs/design.md` if a rule or the interface changed; add a line to `docs/decisions.md` if something was decided; open or close issues.
3. Commit, push, wait for the deploy, read the preview's tab title.
4. Open or update the pull request.
