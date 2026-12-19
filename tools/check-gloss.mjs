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
    // a decision at a place has its choices on its tile's card (#125)
    await p.evaluate(() => {
      const { st, select } = window.__tidefall;
      if (st.dilemma.ti >= 0) select(st.list[st.dilemma.ti]);
    });
    await until(p, () => document.querySelector('#insp .evt, #card:not([hidden])'));
    const terms = await p.evaluate(() => [...document.querySelectorAll('#insp .evt .gl, #card:not([hidden]) .gl')].map(g => g.dataset.gl));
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
  await p.hover('#insp .evt .gl, #card:not([hidden]) .gl');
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
  await words(p, expect);
}

// The game's own words (#51): a site's card underlines them, a click opens How to play's Words at the word, and the list
// there can be searched.
export async function words(p, expect) {
  await p.keyboard.press('Escape');
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.dilemma = null;
    const home = st.bld.find(b => b.type === 'habitat');
    window.__tidefall.select(home.tile);
  });
  await until(p, () => document.querySelector('#insp .gl'));
  const terms = await p.evaluate(() => [...document.querySelectorAll('#insp .gl')].map(g => g.dataset.gl));
  console.log('card words:', JSON.stringify(terms));
  expect(terms.length > 0, `a site's card underlines a word (${terms.join()})`);
  const free = await p.evaluate(() => {
    const g = [...document.querySelectorAll('#insp .gl')].find(g => !g.closest('button'));
    if (!g) return null;
    g.scrollIntoView({ block: 'center' });
    return g.dataset.gl;
  });
  expect(free, 'one of them is outside a button');
  if (!free) return;
  await p.click(`#insp .gl[data-gl="${free}"]:not(button .gl)`);
  await until(p, k => document.getElementById('guideVeil').classList.contains('show') && document.getElementById('gw-' + k), free);
  const lit = await p.evaluate(k => {
    const w = document.getElementById('gw-' + k);
    return !!w && w.classList.contains('lit') && document.getElementById('guideVeil').classList.contains('show');
  }, free);
  expect(lit, `clicking "${free}" opens Words at it`);
  await p.screenshot({ path: 'gloss-words.png' });
  const all = await p.evaluate(() => document.querySelectorAll('#guideBody .word').length);
  await p.fill('#wordQ', 'clustr');
  const left = await p.evaluate(() => [...document.querySelectorAll('#guideBody .word:not([hidden]) dt')].map(d => d.textContent));
  expect(left.includes('Cluster') && left.length < all, `searching "clustr" finds Cluster (${left.join(', ')} of ${all})`);
}
