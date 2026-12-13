// Browser check: a prompt underlines the first mention of a thing a newcomer may not know, and hovering it explains it.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  // bring on decisions until one names something from the glossary
  let found = null;
  for (const id of ['herd', 'wreck', 'storm', 'levee', 'blight', 'floodmine', 'prospectors', 'richvein']) {
    const ok = await p.evaluate(id => {
      const { st, S } = window.__tidefall;
      st.pop = Math.max(st.pop, 20);
      return !S.devEvent(st, id) && !!st.dilemma;
    }, id);
    if (!ok) continue;
    await p.waitForTimeout(500);
    const terms = await p.evaluate(() => [...document.querySelectorAll('#card .gl')].map(g => g.dataset.gl));
    if (terms.length) {
      found = { id, terms };
      break;
    }
  }
  console.log('glossed:', JSON.stringify(found));
  expect(found, 'a prompt underlines a glossary term');
  if (!found) return;
  const dup = found.terms.length !== new Set(found.terms).size;
  expect(!dup, `each term is underlined once per card (${found.terms.join()})`);
  await p.hover('#card .gl');
  await p.waitForTimeout(200);
  const tip = await p.evaluate(() => {
    const t = document.getElementById('gloss');
    return { shown: !t.hidden, text: t.textContent };
  });
  console.log('tip:', JSON.stringify(tip));
  expect(tip.shown && tip.text.length > 20, `hovering it explains it (${tip.text})`);
  await p.screenshot({ path: 'gloss-1.png' });
  await p.mouse.move(5, 5);
  await p.waitForTimeout(150);
  expect(await p.evaluate(() => document.getElementById('gloss').hidden), 'the explanation goes when the pointer leaves');
}
