// Browser check: the zero start (fell by hand, first habitat, people arrive), and the colony drawer, alert chips, chronicle and inspector card.
import { clock, frames, hud, until } from './wait.mjs';
export default async function (p) {
  const size = p.viewportSize();
  const tag = process.env.TAG || `${size.width}`;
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
  console.log('empty:', JSON.stringify(await read()));
  await p.screenshot({ path: `start-${tag}-0.png` });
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
  console.log('forest card:', await p.evaluate(() => document.getElementById('insp').innerText.replace(/\n+/g, ' / ').slice(0, 160)));
  await p.screenshot({ path: `start-${tag}-1.png` });
  await p.click('#insp [data-a="take"]');
  await until(p, () => window.__tidefall.st.res.timber > 0);
  console.log('felled:', JSON.stringify(await read()));
  await p.keyboard.press('Escape');
  await p.keyboard.press('t');
  await until(p, () => window.__tidefall.tray.tool === 'habitat');
  [x, y] = await at('meadow');
  await p.mouse.click(x, y);
  await until(p, () => window.__tidefall.st.bld.length > 0);
  await p.keyboard.press('Escape');
  await p.click('.spd[data-s="4"]');
  await clock(p, 5);
  console.log('landed:', JSON.stringify(await read()));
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
  await frames(p, 3);
  await p.screenshot({ path: `start-${tag}-2.png` });
  console.log('drawer:', await p.evaluate(() => document.getElementById('colony').innerText.replace(/\n+/g, ' / ').slice(0, 420)));
  console.log(
    'alerts:',
    await p.evaluate(() =>
      [...document.querySelectorAll('#alerts > *')].map(a => a.tagName[0] + ':' + a.dataset.go + ':' + a.innerText).join(' | '),
    ),
  );
  await p.keyboard.press('c');
  const chip = await p.$('#alerts button[data-go^="t"]');
  if (chip) {
    await p.evaluate(() =>
      document.querySelector('#alerts button[data-go^="t"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })),
    );
    await until(p, () => document.querySelector('#insp h2'));
    console.log('chip jumped to:', await p.evaluate(() => document.querySelector('#insp h2')?.innerText));
  }
  await p.click('#chronBtn');
  await until(p, () => document.getElementById('chron').classList.contains('open'));
  console.log('chronicle lines:', await p.evaluate(() => [...document.querySelectorAll('#log p')].filter(x => x.offsetParent).length));
  await p.screenshot({ path: `start-${tag}-3.png` });
}
