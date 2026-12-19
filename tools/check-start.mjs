// Browser check: the zero start (fell by hand, first habitat, people arrive), and the colony drawer, alert chips, journal and inspector card.
import { clock, hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  const read = () =>
    p.evaluate(() => {
      const { st } = window.__tidefall;
      return {
        landed: st.landed,
        pop: st.pop,
        t: +st.t.toFixed(1),
        timber: st.res.timber,
        food: Math.round(st.res.food),
        sites: st.bld.length,
        advice: document.getElementById('advice').innerText,
        stew: !!document.getElementById('stewSec'),
      };
    });
  const empty = await read();
  expect(
    !empty.landed && empty.pop === 0 && empty.sites === 0 && /fell/i.test(empty.advice),
    `an empty island, and Next says to fell a forest (${JSON.stringify(empty)})`,
  );
  const at = sel =>
    p.evaluate(sel => {
      const T = window.__tidefall,
        { st, S } = T;
      const home = st.list[st.home],
        far = t => Math.hypot(t.x - home.x, t.z - home.z);
      const t = st.list
        .filter(t =>
          sel === 'forest'
            ? (S.consumable(st, t) || {}).kind === 'forest'
            : S.canPlace(st, 'habitat', t).ok && t.terrain === 'meadow' && !t.feat,
        )
        .sort((a, b) => far(a) - far(b))[0];
      return T.screen(t);
    }, sel);
  let [x, y] = await at('forest');
  await p.mouse.click(x, y);
  await until(p, () => document.querySelector('#insp [data-a="take"]'));
  const forest = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\n+/g, ' / '));
  expect(/Forest/.test(forest) && /Felled by hand/.test(forest), `a forest's card offers felling by hand (${forest.slice(0, 120)})`);
  await p.click('#insp [data-a="take"]');
  await until(p, () => window.__tidefall.st.res.timber > 0);
  const felled = await read();
  expect(
    felled.timber > 0 && !felled.landed && /habitat/i.test(felled.advice),
    `felling gives timber, and Next turns to a habitat (${JSON.stringify(felled)})`,
  );
  await p.keyboard.press('Escape');
  await p.keyboard.press('t');
  await until(p, () => window.__tidefall.tray.tool === 'habitat');
  [x, y] = await at('meadow');
  await p.mouse.click(x, y);
  await until(p, () => window.__tidefall.st.bld.length > 0);
  await p.keyboard.press('Escape');
  await p.click('.spd[data-s="4"]');
  await clock(p, 5);
  const landed = await read();
  expect(
    landed.landed && landed.pop >= 4 && landed.sites === 1 && landed.t > 0,
    `the first habitat lands colonists and starts the clock (${JSON.stringify(landed)})`,
  );
  // grow it by hand so the drawer and the alerts have something to say
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 250;
    for (const id of ['charcoal', 'steam', 'mining', 'smelting']) st.tech[id] = true;
    st.pop = 22;
    for (const ty of ['farm', 'farm', 'camp', 'pasture', 'wheel', 'lab', 'smelter', 'mine', 'habitat']) {
      const t = st.list.filter(t => S.canPlace(st, ty, t).ok).sort((a, b) => S.effect(st, ty, b, 1).val - S.effect(st, ty, a, 1).val)[0];
      if (t) S.place(st, ty, t);
    }
  });
  await hud(p);
  await p.keyboard.press('c');
  await until(p, () => document.getElementById('colony').innerText.trim());
  const drawer = await p.evaluate(() => document.getElementById('colony').innerText.replace(/\n+/g, ' / '));
  expect(
    /WORK/.test(drawer) && /Farm/.test(drawer) && /Smelter/.test(drawer),
    `the colony drawer lists who gets hands first (${drawer.slice(0, 160)})`,
  );
  const alerts = await p.evaluate(() => [...document.querySelectorAll('#alerts > *')].map(a => a.innerText));
  expect(alerts.length > 0, `the alerts column has something to say (${alerts.join(' | ').slice(0, 160)})`);
  await p.keyboard.press('c');
  const chip = await p.$('#alerts button[data-go^="t"]');
  if (chip) {
    await p.evaluate(() =>
      document.querySelector('#alerts button[data-go^="t"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })),
    );
    await until(p, () => document.querySelector('#insp h2'));
    expect(await p.evaluate(() => !!document.querySelector('#insp h2')?.innerText), 'an alert chip about a place opens that place');
  }
  await p.click('#jrnBtn');
  await until(p, () => !document.getElementById('jrn').hidden);
  const lines = await p.evaluate(() => document.querySelectorAll('#jrnList li').length);
  expect(lines > 3, `the journal keeps what the colony was told (${lines} lines)`);
}
