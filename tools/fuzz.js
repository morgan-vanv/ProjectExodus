// Random play on every map, to shake out crashes and to prove a refactor changed nothing.
//   node tools/fuzz.js            one seed, 15 game-minutes a map: prints a fingerprint of each final state
//   node tools/fuzz.js 1,2,3 40   seeds, and game-minutes a map
// The play is seeded, so the same rules give the same fingerprints. Save the output before a refactor and diff it after.
// FUZZ_DROP is a pattern to cut from the saved state first, for a refactor that only drops a field from it.
require('../src/sim.js');
const S = Sim;
const crypto = require('crypto');
const seeds = (process.argv[2] || '6').split(',').map(Number),
  minutes = +(process.argv[3] || 15);
let bad = 0;
for (const seed of seeds)
  for (const map of Object.keys(S.MAPS)) {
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
      console.log(
        `${seed} ${map.padEnd(12)} ok   ${(st.t / 60).toFixed(0)}m ${String(st.bld.length).padStart(3)} sites ${String(Object.keys(st.tech).length).padStart(2)} tech ${st.over ? 'over ' : ''}${print}`,
      );
    } catch (e) {
      bad++;
      console.log(
        `${seed} ${map.padEnd(12)} FAIL after ${last} at ${(st.t / 60).toFixed(1)}m: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' | ').slice(0, 240)}`,
      );
    }
  }
process.exit(bad ? 1 : 0);
