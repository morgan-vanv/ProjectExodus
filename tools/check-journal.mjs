// Browser check: the journal keeps everything the colony is told (#119). J opens it, newest first; a count on its button says
// how many lines came while it was shut; its filters keep to one kind; a line about a place has Show me; research starting
// is left out; it comes back with the run after a reload.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 300;
    S.place(
      st,
      'lab',
      st.list.find(t => S.canPlace(st, 'lab', t).ok),
    );
    st.res.know = 0;
    const k = Object.keys(S.TECH).find(k => !S.whyNotResearch(st, k));
    S.startResearch(st, k);
    S.devFinish(st);
    // a note about a place, as the rules send one
    const t = st.bld[0].tile;
    st.events.push({ type: 'note', kind: 'good', tile: t, text: 'A test line about a place.' });
  });
  await until(p, () => !document.getElementById('jrnN').hidden);
  const count = await p.evaluate(() => +document.getElementById('jrnN').textContent);
  expect(count > 0, `the button counts lines not yet read (${count})`);
  await p.keyboard.press('j');
  await until(p, () => !document.getElementById('jrn').hidden && document.querySelectorAll('#jrnList li').length > 1);
  const open = await p.evaluate(() => ({
    lines: [...document.querySelectorAll('#jrnList li')].map(li => li.innerText.replace(/\s+/g, ' ')),
    badge: !document.getElementById('jrnN').hidden,
    place: !!document.querySelector('#jrnList li .go'),
  }));
  console.log(JSON.stringify(open.lines.slice(0, 6)));
  expect(open.lines.length > 2, `J opens the journal with its lines (${open.lines.length})`);
  const at = re => open.lines.findIndex(l => re.test(l));
  expect(
    at(/A test line about a place/) >= 0 && at(/A test line about a place/) < at(/An untouched island/),
    `newest first (${open.lines.join(' | ')})`,
  );
  expect(open.place, 'a line about a place has Show me');
  expect(!open.badge, 'opening it reads them');
  expect(!open.lines.some(l => /Research begins/.test(l)), 'research starting is left out');
  await p.screenshot({ path: 'journal-1.png' });
  await p.click('#jrnTabs [data-k="research"]');
  await hud(p);
  const research = await p.evaluate(() => [...document.querySelectorAll('#jrnList li')].map(li => li.innerText.replace(/\s+/g, ' ')));
  expect(
    research.length >= 1 && research.every(l => /Research/.test(l)),
    `the Research filter shows research only (${research.join(' | ')})`,
  );
  await p.keyboard.press('Escape');
  await until(p, () => document.getElementById('jrn').hidden);
  expect(await p.evaluate(() => document.getElementById('jrn').hidden), 'Escape shuts it');
  // the journal is saved with the run
  await p.evaluate(() => window.__tidefall.save && window.__tidefall.save());
  await p.reload();
  await p.waitForFunction(() => window.__tidefall && window.__tidefall.frames > 2);
  const begin = await p.$('#beginBtn');
  if (begin && (await begin.isVisible())) await begin.click();
  await hud(p, 3);
  await p.keyboard.press('j');
  await until(p, () => !document.getElementById('jrn').hidden);
  const back = await p.evaluate(() => [...document.querySelectorAll('#jrnList li')].map(li => li.innerText).join(' | '));
  expect(/A test line about a place/.test(back) && /You return/.test(back), `the journal comes back with the run (${back.slice(0, 160)})`);
}
