// Browser check: marsh in the shallows, reclaiming it, track between storehouses, a pair of substations and their cable.
export default async function (p) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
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
  await p.waitForTimeout(1500);
  console.log('marsh card:', await p.evaluate(() => document.getElementById('insp').innerText.replace(/\n+/g, ' / ').slice(0, 220)));
  await p.screenshot({ path: 'works-1.png' });
  await p.keyboard.press('Escape');
  await p.keyboard.press('l');
  await p.waitForTimeout(200);
  console.log('land tray:', await p.evaluate(() => [...document.querySelectorAll('.tool .n')].map(x => x.textContent).join(', ')));
  await p.keyboard.press('p');
  await p.evaluate(ty => window.__tidefall.showTool(ty), 'substation');
  await p.waitForTimeout(150);
  await p.hover('.tool[data-t="substation"]');
  await p.waitForTimeout(300);
  console.log(
    'substation card:',
    await p.evaluate(() => document.getElementById('toolCard').innerText.replace(/\n+/g, ' / ').slice(0, 260)),
  );
  await p.screenshot({ path: 'works-2.png' });
}
