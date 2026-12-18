// Browser check: a note in the top right stays long enough to read (past the old five seconds), and its × takes it away.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  await p.evaluate(() => window.__tidefall.st.events.push({ type: 'note', kind: 'warn', text: 'A test note to read.' }));
  const has = () => p.evaluate(() => [...document.querySelectorAll('#toasts .toast')].some(t => /A test note to read/.test(t.textContent)));
  await p.waitForTimeout(700);
  expect(await has(), 'the note shows');
  await p.waitForTimeout(7000);
  expect(await has(), 'and is still there after seven seconds');
  await p.screenshot({ path: 'toast-1.png', clip: { x: 1100, y: 80, width: 340, height: 260 } });
  await p.evaluate(() => {
    const t = [...document.querySelectorAll('#toasts .toast')].find(t => /A test note to read/.test(t.textContent));
    t.querySelector('.tx').click();
  });
  await p.waitForTimeout(300);
  expect(!(await has()), 'its × takes it away');
}
