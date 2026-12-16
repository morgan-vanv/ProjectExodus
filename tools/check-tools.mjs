// Browser check: the climate tools. The tech tree with its three new projects, a capture plant and a pump on the island, the cooling chips and the seeding button.
export default async function (p) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    st.pop = 90;
    for (const ty of ['habitat', 'habitat', 'habitat', 'burner', 'burner', 'capture', 'pump', 'farm', 'farm']) {
      for (const k of Object.keys(st.res)) st.res[k] = 280;
      const t = st.list
        .filter(t => S.canPlace(st, ty, t).ok && t.terrain !== 'forest' && (ty !== 'pump' || S.nbrs(st, t).some(S.isWater)))
        .sort((a, b) => a.elev - b.elev)[ty === 'capture' ? 12 : 0];
      if (t) {
        S.place(st, ty, t);
        if (ty === 'habitat') {
          S.upgrade(st, t);
          S.upgrade(st, t);
        }
      }
    }
    S.setPriority(st, 'capture', 3);
    S.setPriority(st, 'pump', 3);
    st.warm = 24;
  });
  await p.click('.spd[data-s="4"]');
  await p.waitForTimeout(3500);
  console.log(
    'gauge:',
    await p.evaluate(() =>
      ['tideName', 'tideLead', 'heatChips', 'coolChips', 'seedBtn']
        .map(id => id + '=' + document.getElementById(id).innerText.replace(/\n+/g, ' '))
        .join(' | '),
    ),
  );
  console.log(
    'sites:',
    await p.evaluate(() =>
      window.__tidefall.st.bld
        .filter(b => b.type === 'capture' || b.type === 'pump')
        .map(b => b.type + ':' + b.status + ':' + b.out.toFixed(2))
        .join(' '),
    ),
  );
  await p.click('#warmBtn'); // seeding lives in the warming panel
  await p.waitForTimeout(200);
  await p.click('#seedBtn');
  await p.waitForTimeout(600);
  console.log(
    'seeded:',
    await p.evaluate(
      () =>
        document.getElementById('seedBtn').innerText +
        ' | rate ' +
        document.getElementById('tideRate').innerText +
        ' | propellant ' +
        Math.round(window.__tidefall.st.res.propellant),
    ),
  );
  await p.screenshot({ path: 'tools-1.png' });
  await p.keyboard.press('l');
  await p.evaluate(() => window.__tidefall.showTool('capture')); // open its tab, as pointing at it would
  await p.waitForTimeout(200);
  await p.hover('.tool[data-t="capture"]');
  await p.waitForTimeout(300);
  console.log('capture card:', await p.evaluate(() => document.getElementById('toolCard').innerText.replace(/\n+/g, ' / ')));
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  await p.waitForTimeout(600);
  await p.evaluate(() => {
    const sc = document.getElementById('techScroll');
    sc.scrollLeft = sc.scrollWidth;
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'tools-2.png' });
  console.log(
    'tech nodes:',
    await p.evaluate(() =>
      ['pumps', 'capture', 'seeding']
        .map(id => id + ':' + !!document.querySelector(`#techNodes [data-id="${id}"], #techNodes [data-t="${id}"]`))
        .join(' '),
    ),
  );
}
