// Browser check: the power ladder. Tidal mill, dam and its pond, oil plant, reactor and uranium mine on the island; the reef; the six-era tree.
import { clock, frames, until } from './wait.mjs';
export default async function (p) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const out = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 280;
    };
    for (const id of Object.keys(S.TECH)) if (id !== 'grid') st.tech[id] = true;
    st.pop = 140;
    const r = [];
    const put = (ty, pick) => {
      fill();
      const c = st.list.filter(t => S.canPlace(st, ty, t).ok && t.terrain !== 'forest');
      const t = pick ? pick(c) : c[0];
      const b = t && S.place(st, ty, t);
      r.push(ty + ':' + (b ? 'placed' : 'none'));
      return b;
    };
    for (let k = 0; k < 6; k++) {
      const b = put('habitat');
      if (b) {
        fill();
        S.upgrade(st, b.tile);
        S.upgrade(st, b.tile);
      }
    }
    put('tidal');
    put('dam', c => c.find(t => S.upstream(st, t)) || c[0]);
    put('oilplant');
    put('reactor', c => c.sort((a, b) => b.elev - a.elev)[0]);
    put('umine');
    fill();
    const sea = st.list.find(t => S.canWork(st, 'reef', t).ok && t.ring <= S.R + 1);
    r.push('reef:' + (sea && S.work(st, 'reef', sea) ? 'sunk' : 'none'));
    for (const ty of ['reactor', 'umine', 'oilplant']) S.setPriority(st, ty, 3);
    fill();
    return r.join(' ');
  });
  console.log(out);
  await p.click('.spd[data-s="2"]');
  await clock(p, 3.5); // long enough for the grid to settle
  console.log(
    'status:',
    await p.evaluate(() =>
      window.__tidefall.st.bld
        .filter(b => ['tidal', 'dam', 'oilplant', 'reactor', 'umine'].includes(b.type))
        .map(b => `${b.type}:${b.status}:${Math.round(b.pcap || 0)}`)
        .join(' '),
    ),
    '| power',
    await p.evaluate(() => JSON.stringify(window.__tidefall.st.power)),
  );
  await p.screenshot({ path: 'power-1.png' });
  await p.keyboard.press('g');
  await p.evaluate(() => window.__tidefall.showTool('reactor'));
  await p.hover('.tool[data-t="reactor"]');
  await until(p, () => document.getElementById('toolCard').innerText.trim());
  console.log('tray:', await p.evaluate(() => [...document.querySelectorAll('.tool .n')].map(x => x.textContent).join(', ')));
  console.log('reactor card:', await p.evaluate(() => document.getElementById('toolCard').innerText.replace(/\n+/g, ' / ').slice(0, 330)));
  await p.screenshot({ path: 'power-2.png' });
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  await until(p, () => document.querySelector('#techNodes .tnode'));
  await p.evaluate(() => {
    const sc = document.getElementById('techScroll');
    sc.scrollLeft = sc.scrollWidth;
  });
  await frames(p, 2);
  await p.screenshot({ path: 'power-3.png' });
  console.log('eras:', await p.evaluate(() => [...document.querySelectorAll('.tera')].map(x => x.textContent).join(' | ')));
}
