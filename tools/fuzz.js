// Random play on every map, to shake out crashes and to prove a refactor changed nothing.
//   node tools/fuzz.js            one seed, 15 game-minutes a map: prints a fingerprint of each final state
//   node tools/fuzz.js 1,2,3 40   seeds, and game-minutes a map
//   node tools/fuzz.js --check    plays the fixed answer set and fails if any fingerprint differs from tools/fingerprints.txt
//   node tools/fuzz.js --update   plays the answer set and rewrites tools/fingerprints.txt: for a pull request that changes a rule on purpose
// The play is seeded, so the same rules give the same fingerprints. A refactor that changes no rule keeps the answer set as it is.
// FUZZ_DROP is a pattern to cut from the saved state first, for a refactor that only drops a field from it.
// Each game runs in its own worker, so the answer set takes a few seconds rather than a few dozen.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const path = require('path');
const fs = require('fs');
const os = require('os');

// The answer set: every map, three seeds, four game-minutes each. Short enough for every `npm test`,
// long enough that each game builds about 50 sites, researches about 40 projects, meets events and saves and loads along the way.
const SET = { seeds: [1, 2, 3], minutes: 4 };
const FILE = path.join(__dirname, 'fingerprints.txt');

// One game: seeded random play, then a fingerprint of the final saved state. Returns the line fuzz prints.
function play(seed, map, minutes) {
  require('../src/sim.js');
  const S = Sim;
  const crypto = require('crypto');
  const st = S.create(seed, map);
  S.settle(st);
  let r = seed * 7919 + 13;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff,
    pick = a => a[Math.floor(rnd() * a.length)];
  let last = '';
  try {
    for (let i = 0; i < 60 * minutes * 4 && !st.over; i++) {
      last = 'tick';
      S.tick(st, 0.25);
      st.events.length = 0;
      if (st.dilemma) {
        last = 'dilemma ' + st.dilemma.id;
        S.resolveDilemma(st, Math.floor(rnd() * S.EVENTS[st.dilemma.id].options.length));
      }
      if (i % 3) continue;
      if (rnd() < 0.5) for (const k in st.res) st.res[k] = Math.max(st.res[k], 150 + rnd() * 150);
      if (st.pop < 30 + i / 40) st.pop += 1;
      if (st.over) break;
      if (rnd() < 0.3) st.warm = Math.max(0, st.warm - 0.5);
      const a = rnd();
      if (a < 0.35) {
        const ty = pick(S.BUILD_ORDER),
          c = st.list.filter(t => S.canPlace(st, ty, t).ok),
          t = c.length ? pick(c) : null;
        last = 'place ' + ty;
        if (t) {
          S.effect(st, ty, t, 1);
          S.ripple(st, ty, t, 1);
          S.place(st, ty, t);
        }
      } else if (a < 0.55) {
        const id = pick(Object.keys(S.LANDWORK)),
          c = st.list.filter(t => S.canWork(st, id, t).ok),
          t = c.length ? pick(c) : null;
        last = 'work ' + id;
        if (t) S.work(st, id, t);
      } else if (a < 0.7) {
        const b = pick(st.bld);
        last = 'upgrade';
        if (b && S.canUpgrade(st, b.tile).ok) S.upgrade(st, b.tile);
      } else if (a < 0.85) {
        const id = pick(Object.keys(S.TECH));
        last = 'queue ' + id;
        S.queueResearch(st, id);
        S.queueBlock(st);
      } else if (a < 0.86) {
        const b = pick(st.bld);
        last = 'demolish';
        if (b && st.bld.length > 3) S.demolish(st, b);
      } else if (a < 0.95) {
        const t = pick(st.list);
        last = 'consume';
        if (S.consumable(st, t)) S.consume(st, t);
      } else {
        last = 'save';
        const x = S.deserialize(S.serialize(st));
        if (!x) throw new Error('save round trip failed');
        S.tick(x, 0.25);
        for (const b of x.bld) S.effect(x, b.type, b.tile, b.level);
      }
      if (i % 30 === 0) {
        last = 'previews';
        for (const ty of S.BUILD_ORDER)
          for (const t of st.list.filter(t => S.canPlace(st, ty, t).ok).slice(0, 6)) {
            S.effect(st, ty, t, 1);
            S.ripple(st, ty, t, 1);
          }
        for (const b of st.bld) {
          if (S.canUpgrade(st, b.tile).ok) S.ripple(st, b.type, b.tile, b.level + 1);
          S.effect(st, b.type, b.tile, b.level);
        }
        S.roles(st);
        S.readiness(st);
        S.score(st);
        S.warming(st);
      }
    }
    const print = crypto
      .createHash('sha1')
      .update(process.env.FUZZ_DROP ? S.serialize(st).replace(new RegExp(process.env.FUZZ_DROP, 'g'), '') : S.serialize(st))
      .digest('hex')
      .slice(0, 12);
    return `${seed} ${map.padEnd(12)} ok   ${(st.t / 60).toFixed(0)}m ${String(st.bld.length).padStart(3)} sites ${String(Object.keys(st.tech).length).padStart(2)} tech ${st.over ? 'over ' : ''}${print}`;
  } catch (e) {
    return `${seed} ${map.padEnd(12)} FAIL after ${last} at ${(st.t / 60).toFixed(1)}m: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' | ').slice(0, 240)}`;
  }
}

if (!isMainThread) parentPort.postMessage(play(workerData.seed, workerData.map, workerData.minutes));
else main();

// Plays every game, a worker each and one a core, and hands back the lines in seed and map order.
async function playAll(seeds, minutes) {
  require('../src/sim.js');
  const games = seeds.flatMap(seed => Object.keys(Sim.MAPS).map(map => ({ seed, map, minutes })));
  const out = new Array(games.length);
  let next = 0;
  const lane = async () => {
    while (next < games.length) {
      const k = next++;
      out[k] = await new Promise((done, fail) => {
        const w = new Worker(__filename, { workerData: games[k] });
        w.once('message', done);
        w.once('error', fail);
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(games.length, os.cpus().length) }, lane));
  return out;
}

async function main() {
  const mode = process.argv[2];
  if (mode === '--check' || mode === '--update') {
    const lines = await playAll(SET.seeds, SET.minutes);
    const failed = lines.filter(l => / FAIL /.test(l));
    if (failed.length) {
      console.log(failed.join('\n'));
      process.exit(1);
    }
    const got = lines.join('\n') + '\n';
    if (mode === '--update') {
      fs.writeFileSync(FILE, got);
      console.log(`fingerprints: wrote ${lines.length} games to tools/fingerprints.txt`);
      return;
    }
    const want = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
    if (got === want) return console.log(`fingerprints: ${lines.length} games play the same as tools/fingerprints.txt`);
    const was = want.split('\n');
    console.log('fingerprints: the game plays differently from tools/fingerprints.txt');
    lines.forEach((l, k) => {
      if (l !== was[k]) console.log(`  was  ${was[k] || '(nothing)'}\n  now  ${l}`);
    });
    console.log(
      'A refactor should change nothing: find what changed. A rule changed on purpose: run `npm run fingerprints` and commit the file.',
    );
    process.exit(1);
  }
  const seeds = (mode || '6').split(',').map(Number),
    minutes = +(process.argv[3] || 15);
  const lines = await playAll(seeds, minutes);
  console.log(lines.join('\n'));
  process.exit(lines.some(l => / FAIL /.test(l)) ? 1 : 0);
}
