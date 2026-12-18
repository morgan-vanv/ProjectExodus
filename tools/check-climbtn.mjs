// Browser check: research, warming and the sea are three buttons of one width down the left, research first; warming and
// the sea open the old panels; the ship is bottom right; a change since a button was opened puts a dot on it.
import { shows, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const R = id => p.evaluate(id => document.getElementById(id).getBoundingClientRect().toJSON(), id);
  const warm = await R('warmBtn'),
    sea = await R('seaBtn'),
    tech = await R('techBtn'),
    ship = await R('ship'),
    vw = p.viewportSize();
  expect(
    [sea, tech].every(r => Math.abs(r.width - warm.width) < 1 && Math.abs(r.left - warm.left) < 1) &&
      tech.bottom <= warm.top &&
      warm.bottom <= sea.top &&
      tech.height >= warm.height,
    `research, warming and the sea are one column of buttons, research first and no smaller (${JSON.stringify({ warm, sea, tech })})`,
  );
  expect(ship.right > vw.width - 40 && ship.bottom > vw.height - 60, `the ship panel is bottom right (${JSON.stringify(ship)})`);
  const hidden = id => p.evaluate(id => document.getElementById(id).hidden, id);
  expect((await hidden('tide')) && (await hidden('seaPop')), 'both popovers start closed');
  expect(!(await p.evaluate(() => !document.querySelector('#warmBtn .dot').hidden)), 'no dot at the start of a run');
  await p.screenshot({ path: 'clim-1.png' });
  const open = (tide, sea) =>
    until(p, ([a, b]) => document.getElementById('tide').hidden === !a && document.getElementById('seaPop').hidden === !b, [tide, sea]);
  await p.click('#warmBtn');
  await open(true, false);
  expect(!(await hidden('tide')) && (await hidden('seaPop')), 'Warming opens the world panel');
  await p.screenshot({ path: 'clim-2.png' });
  await p.click('#seaBtn');
  await open(false, true);
  expect((await hidden('tide')) && !(await hidden('seaPop')), 'the sea button opens the sea panel, and closes the other');
  await p.mouse.click(vw.width / 2, vw.height / 2);
  await open(false, false);
  expect((await hidden('tide')) && (await hidden('seaPop')), 'a click elsewhere closes it');
  // warming jumps: the warming button gets its dot, and opening it clears it
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.warm = 45;
    st.warmRate = 3;
  });
  await until(p, () => !document.querySelector('#warmBtn .dot').hidden && /\bs2\b/.test(document.getElementById('warmBtn').className));
  const dot = () => p.evaluate(() => !document.querySelector('#warmBtn .dot').hidden);
  const cls = await p.evaluate(() => document.getElementById('warmBtn').className);
  expect(await dot(), `a change puts a dot on the warming button (${cls})`);
  expect(/\bs2\b/.test(cls), `and it shows the world is past tipping (${cls})`);
  await p.screenshot({ path: 'clim-3.png' });
  await p.click('#warmBtn');
  await until(p, () => document.querySelector('#warmBtn .dot').hidden);
  expect(!(await dot()), 'opening it clears the dot');
  // the Research button says where research stands: nothing chosen, waiting on goods, in hand
  const btn = () =>
    p.evaluate(() => ({
      cls: document.getElementById('techBtn').className,
      text: document.getElementById('techBtn').innerText.replace(/\s+/g, ' '),
      icon: !!document.querySelector('#techNote svg, #techNote .ri'),
    }));
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.research = null;
    st.queue = [];
    st.res.know = 12;
  });
  await shows(p, '#techBtn', /Choose a project.*12\/\d+ stored/);
  const idle = await btn();
  expect(
    /\bping\b/.test(idle.cls) && /Choose a project/.test(idle.text) && /12\/\d+ stored/.test(idle.text) && idle.icon,
    'with nothing chosen it says so, shows what is stored with the knowledge mark, and breathes: ' + JSON.stringify(idle),
  );
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    st.res.timber = 5;
    st.res.stone = 0;
    S.queueResearch(st, 'mining');
  });
  await shows(p, '#techBtn', /Next: Mining/i);
  const wait = await btn();
  expect(
    !/\bping\b/.test(wait.cls) && /Next: Mining/i.test(wait.text) && /Needs\s*\d+/.test(wait.text),
    'with a project queued and unpaid it names the project and what it still needs: ' + JSON.stringify(wait),
  );
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.res.timber = 300;
    st.res.stone = 300;
  });
  await shows(p, '#techBtn', /Mining \d+\/\d+/i);
  const hand = await btn();
  expect(
    !/\bping\b/.test(hand.cls) && /Mining \d+\/\d+/i.test(hand.text),
    'in hand it names the project and how full it is: ' + JSON.stringify(hand),
  );
}
