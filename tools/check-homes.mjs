// Browser check: a home says how it is to live in. The card names its size, who lives there and each thing at its door; a poor
// or bad home wears a mark on the map; the colony is told once, with a way to go there; the preview says it before it is built.
import { cardSays, clock, shows } from './wait.mjs';
export default async function (p, expect) {
  const card = () => p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  let home;
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const made = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(S.TECH)) st.tech[k] = true;
    st.tech.medicine = false;
    st.tech.simulacrum = false;
    // Prevent a neighbouring ruin from awarding a technology under test.
    for (const t of st.list) if (t.find === 'ruin') t.find = null;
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
    for (const n of nb(a)) if (n.terrain === 'forest') n.terrain = 'meadow'; // nothing at its door, for or against
    S.place(st, 'habitat', a);
    window.__home = a.i;
    window.__tidefall.look(a, 9);
    window.__tidefall.select(a);
    return !!a.b;
  });
  expect(made, 'a cottage is built');
  home = await p.evaluate(() => window.__home);
  // let the rules run a moment first: the riches above bring on a burst of 'First steel' notices, and four at once would
  // push the home's notice out of the stack
  await clock(p, 0.6);
  await cardSays(p, home, /A good home/);
  let c = await card();
  expect(
    /Cottage/.test(c) && /Home to \d+ of \d+/.test(c) && /A good home/.test(c),
    `the card names a cottage, who lives there, and that it is a good home (${c.slice(0, 160)})`,
  );
  expect(/Raise to a block/i.test(c), 'the upgrade is to a block');
  // industry at the door: a poor home, a mark over it, and a notice
  await p.evaluate(() => {
    const { st, S } = window.__tidefall,
      a = st.list[window.__home];
    const k = S.nbrs(st, a).find(n => n && S.canPlace(st, 'kiln', n).ok);
    S.place(st, 'kiln', k);
  });
  await cardSays(p, home, /A poor home/);
  await shows(p, '#toasts .toast', /A home is poor/);
  await shows(p, '#badges .badge.warn', /poor home/);
  c = await card();
  expect(
    /A poor home/.test(c) && /half as fast/.test(c) && /industry at the door/.test(c),
    `beside a kiln the card says a poor home, and why (${c.slice(0, 220)})`,
  );
  const toast = await p.evaluate(() =>
    [...document.querySelectorAll('#toasts .toast')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '),
  );
  expect(
    /A home is poor: industry at the door\. People are slow to move in/.test(toast) && /Show me/i.test(toast),
    `the colony is told, with a way to go there (${toast})`,
  );
  const badge = await p.evaluate(() =>
    [...document.querySelectorAll('#badges .badge')].map(e => e.className + ':' + e.innerText).join(' | '),
  );
  expect(/warn:poor home/.test(badge), `the home wears a poor-home mark (${badge})`);
  // foul ground: a bad home, a red mark
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    window.__foul = setInterval(() => (st.list[window.__home].poll = 0.6), 50);
  });
  await cardSays(p, home, /A bad home/);
  await shows(p, '#badges .badge.bad', /bad home/);
  c = await card();
  expect(/A bad home/.test(c) && /half full/.test(c), `on foul ground the card says a bad home (${c.slice(0, 220)})`);
  const badge2 = await p.evaluate(() =>
    [...document.querySelectorAll('#badges .badge')].map(e => e.className + ':' + e.innerText).join(' | '),
  );
  expect(/bad:bad home/.test(badge2), `and the mark turns red (${badge2})`);
  // the people panel counts the empty rooms by the kind of home
  await p.hover('#stPop');
  await shows(p, '#flowtip', /Empty rooms/i);
  const flow = await p.evaluate(() => document.getElementById('flowtip').innerText.replace(/\s+/g, ' '));
  expect(/Empty rooms/i.test(flow), `the people panel counts the empty rooms (${flow.slice(0, 200)})`);
  await p.mouse.move(600, 500);
  // a tower: the button says what it will draw, and a dark tower is a bad home
  await p.evaluate(() => {
    clearInterval(window.__foul);
    const { st, S } = window.__tidefall,
      a = st.list[window.__home];
    a.poll = 0;
    st.tech.medicine = true;
    S.upgrade(st, a);
    window.__tidefall.select(a);
  });
  // and a good home again, before it is raised: the rules must see it turn bad for the colony to be told
  await cardSays(p, home, /A good home/);
  c = await card();
  expect(
    /Block/.test(c) && /Raise to a tower/i.test(c) && /draws 1 power/.test(c),
    `a block's upgrade says a tower draws power (${c.slice(0, 260)})`,
  );
  await p.evaluate(() => {
    const { st, S } = window.__tidefall,
      a = st.list[window.__home];
    for (const k of Object.keys(st.res)) st.res[k] = 5000;
    st.res.know = 0;
    S.upgrade(st, a);
  });
  await cardSays(p, home, /the tower is dark/);
  await shows(p, '#toasts .toast', /A tower has no power/);
  c = await card();
  expect(
    /Tower/.test(c) && /A bad home/.test(c) && /the tower is dark/.test(c),
    `a tower with no power is a bad home, and says so (${c.slice(0, 260)})`,
  );
  const toast2 = await p.evaluate(() =>
    [...document.querySelectorAll('#toasts .toast')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '),
  );
  expect(/A tower has no power/.test(toast2), `and the colony is told (${toast2})`);
}
