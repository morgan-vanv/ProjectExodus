// Browser check: a colony with one of everything survives a save and a reload: the same sites, the same works, the
// research that was waiting, and a clock that waits, paused, until Space. (Hovering every tool over that colony is check-hover.)
import { clock, frames } from './wait.mjs';

// One of everything the rules let be built on this island, every land work done once, and a research waiting. Shared
// with check-hover, which needs the same full colony.
export async function buildAll(p) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  return p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    T.settle();
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 5000;
    };
    for (const id of Object.keys(S.TECH)) if (id !== 'grid') st.tech[id] = true;
    st.pop = 150;
    let n = 0;
    for (const ty of S.BUILD_ORDER) {
      fill();
      const t = st.list.find(t => S.canPlace(st, ty, t).ok);
      if (t && S.place(st, ty, t)) n++;
    }
    for (const id of Object.keys(S.LANDWORK)) {
      fill();
      const t = st.list.find(t => S.canWork(st, id, t).ok);
      if (t && S.work(st, id, t)) n++;
    }
    fill();
    S.queueResearch(st, 'grid');
    return n;
  });
}

// What a reload must keep, read the same way before and after.
const kept = () => {
  const { st } = window.__tidefall;
  return {
    sites: st.bld.length,
    kinds: [...new Set(st.bld.map(b => b.type))].sort().join(' '),
    rails: st.list.filter(t => t.rail).length,
    landed: !!st.landed,
    research: [st.research && st.research.id].concat(st.queue).join(' '),
  };
};

export default async function (p, expect) {
  const n = await buildAll(p);
  expect(n > 40, `one of everything is built (${n})`);
  // paused, so that the colony read here is the one saved, and the one saved again as the page goes
  await p.click('#pauseBtn');
  await frames(p, 2);
  const before = await p.evaluate(kept);
  const t0 = await p.evaluate(() => (window.__tidefall.save(), window.__tidefall.st.t));
  await p.reload();
  await p.waitForFunction(() => window.__tidefall && window.__tidefall.frames > 2);
  const after = await p.evaluate(kept);
  for (const k of Object.keys(before))
    expect(before[k] === after[k], `a reload keeps the ${k} (${String(before[k]).slice(0, 80)} then ${String(after[k]).slice(0, 80)})`);
  const t1 = await p.evaluate(() => window.__tidefall.st.t);
  expect(Math.abs(t1 - t0) < 1, `and the clock where it was (${t0.toFixed(1)} then ${t1.toFixed(1)})`);
  // it comes back paused, and Space resumes
  await frames(p, 10);
  const t2 = await p.evaluate(() => window.__tidefall.st.t);
  expect(t2 === t1, `it comes back paused (${t1.toFixed(2)} then ${t2.toFixed(2)})`);
  await p.keyboard.press('Space');
  expect(await clock(p, 2), 'and Space sets it going again');
}
