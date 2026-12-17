// Browser check: marsh in the shallows, reclaiming it, track between storehouses, a pair of substations and their cable.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  console.log(
    await p.evaluate(() => {
      const T = window.__tidefall,
        { st, S } = T;
      const fill = () => {
        for (const k of Object.keys(st.res)) st.res[k] = 290;
      };
      const r = [];
      for (const id of Object.keys(S.TECH)) if (id !== 'grid') st.tech[id] = true;
      st.pop = 40;
      fill();
      const shal = st.list.filter(t => t.terrain === 'sea' && S.canWork(st, 'marsh', t).ok);
      for (const t of shal.slice(0, 3)) {
        fill();
        S.work(st, 'marsh', t);
      }
      r.push('marsh in shallows: ' + shal.slice(0, 3).filter(t => t.terrain === 'marsh').length);
      shal[0].marsh = S.MARSH_GROW;
      fill();
      r.push('reclaim: ' + S.work(st, 'reclaim', shal[0]));
      fill();
      const a = st.list.find(
        t =>
          S.canPlace(st, 'storehouse', t).ok &&
          t.terrain === 'meadow' &&
          S.nbrs(st, t).filter(n => n && n.terrain === 'meadow' && !n.b && !n.river).length >= 3,
      );
      S.place(st, 'storehouse', a);
      let laid = 0,
        cur = a;
      for (let k = 0; k < 3; k++) {
        fill();
        const nx = S.nbrs(st, cur).find(n => n && S.canWork(st, 'rail', n).ok);
        if (!nx) break;
        S.work(st, 'rail', nx);
        laid++;
        cur = nx;
      }
      r.push('track: ' + laid);
      fill();
      const e = st.list.find(t => S.canPlace(st, 'burner', t).ok && t.terrain === 'meadow' && !S.nbrs(st, t).some(n => n && n.b));
      S.place(st, 'burner', e);
      fill();
      const s1 = S.nbrs(st, e).find(n => n && S.canPlace(st, 'substation', n).ok);
      S.place(st, 'substation', s1);
      fill();
      const s2 = st.list.find(
        t => S.hexDist(t, s1) >= 4 && S.hexDist(t, s1) <= 6 && S.canPlace(st, 'substation', t).ok && t.terrain === 'meadow',
      );
      const b = S.place(st, 'substation', s2);
      r.push('pair: ' + !!(b && b.link));
      T.select(shal[1]);
      fill();
      return r.join(' | ');
    }),
  );
  await hud(p);
  console.log('marsh card:', await p.evaluate(() => document.getElementById('insp').innerText.replace(/\n+/g, ' / ').slice(0, 220)));
  await p.screenshot({ path: 'works-1.png' });
  await p.keyboard.press('Escape');
  // L takes up the first thing in the Land tab, and L again the next; pointing at the tab opens it with both in it
  const tray = () => p.evaluate(() => ({ ...window.__tidefall.tray, on: document.querySelector('.catb.on')?.dataset.cat }));
  await p.keyboard.press('l');
  const l1 = await tray();
  await p.keyboard.press('l');
  const l2 = await tray();
  expect(l1.cat === 'Land' && l1.on === 'Land' && l1.tool, 'works: L opens the Land tab with a tool in hand: ' + JSON.stringify(l1));
  expect(l2.cat === 'Land' && l2.tool && l2.tool !== l1.tool, `works: L again steps to the next land tool (${l1.tool} to ${l2.tool})`);
  await p.hover('.catb[data-cat="Land"]');
  await until(p, () => document.querySelectorAll('#tools .tool').length > 1);
  const shown = await p.evaluate(() => [...document.querySelectorAll('#tools .tool')].map(b => b.dataset.t));
  expect(shown.includes(l1.tool) && shown.includes(l2.tool), 'works: the Land tab shows both: ' + shown.join(', '));
  await p.mouse.move(700, 300); // away from the tray, which folds a moment later
  await until(p, () => !document.querySelector('#tools .tool'));
  await p.keyboard.press('g');
  await p.evaluate(() => window.__tidefall.showTool('substation'));
  await p.hover('.tool[data-t="substation"]');
  await until(p, () => document.getElementById('toolCard').innerText.trim());
  console.log(
    'substation card:',
    await p.evaluate(() => document.getElementById('toolCard').innerText.replace(/\n+/g, ' / ').slice(0, 260)),
  );
  await p.screenshot({ path: 'works-2.png' });
}
