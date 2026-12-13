// Browser check: dragging with the right or middle button slides the view, the left turns it, and a middle click selects nothing.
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
  // the right button does the same: it moves the view, and only the left button turns it
  await p.mouse.move(720, 450);
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(620, 380, { steps: 8 });
  await p.mouse.up({ button: 'right' });
  const c = await at();
  expect(
    Math.hypot(c.x - b.x, c.z - b.z) > 0.5 && c.theta === b.theta,
    `a right drag slides the view and does not turn it (${JSON.stringify(b)} to ${JSON.stringify(c)})`,
  );
  await p.mouse.move(720, 450);
  await p.mouse.down({ button: 'left' });
  await p.mouse.move(820, 450, { steps: 8 });
  await p.mouse.up({ button: 'left' });
  const e = await at();
  expect(e.theta !== c.theta && Math.hypot(e.x - c.x, e.z - c.z) < 0.01, 'a left drag turns the view and does not move it');
  await p.mouse.click(720, 450, { button: 'middle' });
  await p.waitForTimeout(200);
  expect(await p.evaluate(() => document.getElementById('insp').hidden), 'a middle click selects nothing');
}
