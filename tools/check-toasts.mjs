// Browser check: a notice about a place is not pushed off the stack by a run of plain notices after it, and firsts that
// land together share one notice (#76).
import { cardSays, shows, until } from './wait.mjs';
const stack = p => p.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map(e => e.innerText.replace(/\s+/g, ' ')));
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  // a home with nothing at its door, then a kiln beside it: a poor home, and a notice that says where (as in check-homes)
  const home = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(S.TECH)) st.tech[k] = true;
    st.tech.medicine = false;
    st.tech.simulacrum = false;
    for (const k of Object.keys(st.res)) st.res[k] = 5000;
    st.res.know = 0;
    const nb = t => S.nbrs(st, t).filter(Boolean),
      open = t => t.terrain === 'meadow' && !t.b && !t.river && !t.feat && !t.flooded;
    const a = st.list.find(
      t =>
        open(t) &&
        nb(t).filter(open).length >= 2 &&
        S.canPlace(st, 'habitat', t).ok &&
        !nb(t).some(n => n.b || n.river || n.flooded || ['sea', 'lake'].includes(n.terrain)),
    );
    if (!a) return null;
    for (const n of nb(a)) if (n.terrain === 'forest') n.terrain = 'meadow';
    S.place(st, 'habitat', a);
    return a.i;
  });
  expect(home !== null, 'a home is built');
  await cardSays(p, home, /A good home/);
  await p.evaluate(i => {
    const { st, S } = window.__tidefall,
      a = st.list[i];
    S.place(
      st,
      'kiln',
      S.nbrs(st, a).find(n => n && S.canPlace(st, 'kiln', n).ok),
    );
  }, home);
  expect(await shows(p, '#toasts .toast.go', /A home is poor/), 'the colony is told of the poor home, with a way to go there');
  // the pointer rests on it, as a reader's would, so its ten seconds cannot run out while a slow machine draws the rest (#108)
  await p.evaluate(() =>
    [...document.querySelectorAll('#toasts .toast.go')]
      .find(e => /A home is poor/.test(e.innerText))
      .dispatchEvent(new PointerEvent('pointerenter')),
  );
  // four plain notices, one after another, after the place notice: the stack holds three
  for (const [k, re] of [
    ['steel', /First steel/],
    ['elec', /First electronics/],
    ['fuel', /First fuel/],
    ['steel', /First steel/],
  ]) {
    // mark the newest notice, then wait for a new one above it that says this first
    await p.evaluate(k => {
      window.__top = document.querySelector('#toasts .toast');
      delete window.__tidefall.notes.miles[k];
    }, k);
    const came = await until(
      p,
      src => {
        const el = document.querySelector('#toasts .toast');
        return !!el && el !== window.__top && new RegExp(...src).test(el.innerText);
      },
      [re.source, re.flags],
    );
    expect(came, `a plain notice comes: ${re.source}`);
  }
  let s = await stack(p);
  console.log(JSON.stringify(s));
  expect(s.length <= 3, `the stack still holds three at most (${s.length})`);
  expect(
    s.some(t => /A home is poor/.test(t) && /Show me/i.test(t)),
    `the place notice is still there after four plain ones (${s.join(' | ')})`,
  );
  // firsts that land in the same moment: one notice that says all of them
  await p.evaluate(() => {
    const m = window.__tidefall.notes.miles;
    delete m.elec;
    delete m.fuel;
  });
  expect(await shows(p, '#toasts .toast.mile', /First electronics\. First fuel\./), 'two firsts at once come as one notice');
  s = await stack(p);
  console.log(JSON.stringify(s));
  expect(s.filter(t => /First fuel/.test(t)).length <= 2, `the pair did not take two places (${s.join(' | ')})`);
  expect(
    s.some(t => /A home is poor/.test(t)),
    `and the place notice is still there (${s.join(' | ')})`,
  );
}
