// Browser check: the second half of the tree. A greenhouse on the island, a level 4 habitat in the inspector, shift work in the colony drawer, the new projects on the tree.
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
        for (const k of Object.keys(st.res)) st.res[k] = 280;
      };
      for (const id of Object.keys(S.TECH)) st.tech[id] = true;
      st.pop = 60;
      fill();
      const hab = st.bld.find(b => b.type === 'habitat');
      for (let k = 0; k < 3; k++) {
        fill();
        S.upgrade(st, hab.tile);
      }
      fill();
      const g = S.place(
        st,
        'greenhouse',
        st.list.find(t => S.canPlace(st, 'greenhouse', t).ok && t.terrain === 'meadow'),
      );
      fill();
      S.place(
        st,
        'burner',
        st.list.find(t => S.canPlace(st, 'burner', t).ok),
      );
      fill();
      T.select(hab.tile);
      return `habitat level ${hab.level}, greenhouse ${g ? 'placed' : 'none'}, crew ${g && S.crewOf(st, g)}`;
    }),
  );
  await p.click('.spd[data-s="2"]');
  await p.waitForTimeout(2500);
  console.log('card:', await p.evaluate(() => document.getElementById('insp').innerText.replace(/\n+/g, ' / ').slice(0, 200)));
  await p.screenshot({ path: 'tree2-1.png' });
  await p.keyboard.press('Escape');
  await p.keyboard.press('c');
  await p.waitForTimeout(400);
  console.log('drawer:', await p.evaluate(() => document.getElementById('colony').innerText.replace(/\n+/g, ' / ').slice(0, 200)));
  await p.keyboard.press('c');
  await p.keyboard.press('f');
  await p.waitForTimeout(200);
  console.log('food tray:', await p.evaluate(() => [...document.querySelectorAll('.tool .n')].map(x => x.textContent).join(', ')));
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  await p.waitForTimeout(600);
  await p.evaluate(() => {
    const sc = document.getElementById('techScroll');
    sc.scrollLeft = sc.scrollWidth;
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'tree2-2.png' });
  console.log('projects:', await p.evaluate(() => Object.keys(window.__tidefall.S.TECH).length));
}
