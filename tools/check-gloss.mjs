// Browser check: a prompt underlines the first mention of a thing a newcomer may not know, and hovering it explains it.
import { until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  // bring on decisions until one names something from the glossary
  let found = null;
  for (const id of ['wreck', 'levee', 'blight', 'richvein', 'spill', 'castaways']) {
    const ok = await p.evaluate(id => {
      const { st, S } = window.__tidefall;
      st.pop = Math.max(st.pop, 20);
      return !S.devEvent(st, id) && !!st.dilemma;
    }, id);
    if (!ok) continue;
    await until(p, () => document.getElementById('card').innerText.trim());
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
  await until(p, () => !document.getElementById('gloss').hidden);
  const tip = await p.evaluate(() => {
    const t = document.getElementById('gloss');
    return { shown: !t.hidden, text: t.textContent };
  });
  console.log('tip:', JSON.stringify(tip));
  expect(tip.shown && tip.text.length > 20, `hovering it explains it (${tip.text})`);
  await p.screenshot({ path: 'gloss-1.png' });
  await p.mouse.move(5, 5);
  await until(p, () => document.getElementById('gloss').hidden);
  expect(await p.evaluate(() => document.getElementById('gloss').hidden), 'the explanation goes when the pointer leaves');
}
