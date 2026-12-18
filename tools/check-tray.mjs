// Browser check: the build tray, its groups and letter keys, the tool card, and guidance in the alerts column.
export default async function (p) {
  const size = p.viewportSize();
  const tag = process.env.TAG || `${size.width}`;
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(600);
  const cats = () =>
    p.evaluate(() => [...document.querySelectorAll('.catb')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(' '));
  console.log('start groups:', await cats(), '| advice:', await p.evaluate(() => document.getElementById('advice').innerText));
  await p.keyboard.press('f');
  await p.keyboard.press('Escape');
  await p.hover('.catb[data-cat="Food"]'); // the tray is folded at rest: pointing at a tab opens it
  await p.hover('.tool[data-t="farm"]');
  await p.waitForTimeout(200);
  console.log('farm card:', await p.evaluate(() => document.getElementById('toolCard').innerText.replace(/\n+/g, ' / ')));
  await p.screenshot({ path: `tray-${tag}-1.png` });
  await p.mouse.move(size.width / 2, size.height / 3);
  console.log('card hidden:', await p.evaluate(() => document.getElementById('toolCard').hidden));
  await p.keyboard.press('t');
  await p.waitForTimeout(150);
  console.log('after T:', await cats(), '| tool on:', await p.evaluate(() => (document.querySelector('.tool.on') || {}).dataset?.t));
  await p.keyboard.press('t');
  console.log('T again:', await p.evaluate(() => (document.querySelector('.tool.on') || {}).dataset?.t));
  await p.keyboard.press('Escape');
  console.log('esc:', await p.evaluate(() => !document.querySelector('.tool.on') && document.getElementById('toolCard').hidden));
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
  });
  await p.waitForTimeout(700);
  console.log('all groups:', await cats());
  await p.keyboard.press('g');
  await p.waitForTimeout(200);
  await p.evaluate(ty => window.__tidefall.showTool(ty), 'burner');
  await p.waitForTimeout(150);
  await p.hover('.tool[data-t="burner"]');
  await p.waitForTimeout(200);
  await p.screenshot({ path: `tray-${tag}-2.png` });
  console.log('engine card:', await p.evaluate(() => document.getElementById('toolCard').innerText.replace(/\n+/g, ' / ')));
  const r = await p.evaluate(() => {
    const b = document.getElementById('tools').getBoundingClientRect(),
      t = document.querySelector('.tool').getBoundingClientRect();
    return {
      trayW: Math.round(b.width),
      trayRight: Math.round(b.right),
      tool: Math.round(t.width) + 'x' + Math.round(t.height),
      win: innerWidth,
    };
  });
  console.log('sizes:', JSON.stringify(r));
}
