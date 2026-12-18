// Browser check: the tray folds. At rest only its tabs show; pointing at a tab opens it, resting on another switches to it,
// a diagonal up into the panel does not switch the tabs it crosses, leaving folds it, a letter opens it and Esc folds it.
// The tab row never moves or changes size.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
  });
  await p.mouse.move(400, 300);
  await p.waitForTimeout(800);
  const st = () =>
    p.evaluate(() => ({
      open: document.getElementById('tools').classList.contains('open'),
      cat: window.__tidefall.tray.cat,
      box: (r => `${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`)(
        document.getElementById('tools').getBoundingClientRect(),
      ),
    }));
  const tab = c =>
    p.evaluate(
      c =>
        (r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 }))(document.querySelector(`.catb[data-cat="${c}"]`).getBoundingClientRect()),
      c,
    );
  const rest = await st();
  console.log('rest', JSON.stringify(rest));
  expect(!rest.open, 'at rest it is folded');
  await p.screenshot({ path: 'fold-rest.png' });
  const food = await tab('Food');
  await p.mouse.move(food.x, food.y, { steps: 6 });
  await p.waitForTimeout(100);
  const o1 = await st();
  console.log('hover food', JSON.stringify(o1));
  expect(o1.open && o1.cat === 'Food', 'pointing at Food opens Food');
  const town = await tab('Town');
  await p.mouse.move(town.x, town.y, { steps: 6 });
  await p.waitForTimeout(250);
  const o2 = await st();
  console.log('rest on town', JSON.stringify(o2));
  expect(o2.cat === 'Town', 'resting on Town switches to it');
  await p.screenshot({ path: 'fold-open.png' });
  // diagonal from Food up to the far right of the panel, crossing tabs on the way
  await p.mouse.move(food.x, food.y, { steps: 4 });
  await p.waitForTimeout(250);
  const target = await p.evaluate(() =>
    (r => ({ x: r.right - 40, y: r.top + 60 }))(document.querySelector('.tpanel').getBoundingClientRect()),
  );
  await p.mouse.move(target.x, target.y, { steps: 14 });
  await p.waitForTimeout(250);
  const o3 = await st();
  console.log('diagonal', JSON.stringify(o3));
  expect(o3.cat === 'Food' && o3.open, 'a diagonal up into the panel keeps Food');
  await p.mouse.move(400, 200, { steps: 4 });
  await p.waitForTimeout(500);
  const o4 = await st();
  console.log('left', JSON.stringify(o4));
  expect(!o4.open && o4.box === rest.box, 'leaving folds it, and the tab row never moved');
  await p.keyboard.press('p');
  await p.waitForTimeout(150);
  const o5 = await st();
  console.log('key P', JSON.stringify(o5));
  expect(o5.open && o5.cat === 'Power', 'P opens Power');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(100);
  expect(!(await st()).open, 'Esc folds it');
}
