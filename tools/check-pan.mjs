// Browser check: dragging with the middle button slides the view, and a middle click selects nothing.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const at = () => p.evaluate(() => window.__tidefall.view);
  const a = await at();
  await p.mouse.move(720, 450);
  await p.mouse.down({ button: 'middle' });
  await p.mouse.move(820, 520, { steps: 8 });
  await p.mouse.up({ button: 'middle' });
  const b = await at();
  expect(
    Math.hypot(b.x - a.x, b.z - a.z) > 0.5 && b.theta === a.theta,
    `a middle drag slides the view and does not turn it (${JSON.stringify(a)} to ${JSON.stringify(b)})`,
  );
  await p.mouse.click(720, 450, { button: 'middle' });
  await p.waitForTimeout(200);
  expect(await p.evaluate(() => document.getElementById('insp').hidden), 'a middle click selects nothing');
}
