// Browser check: the playtest kit. The menu names the build; a run goes out as a file and comes back from one; Send
// feedback pauses the game, takes typing without moving the island, and makes a report; an error is kept for the report.
import fs from 'fs';
import { until } from './wait.mjs';
export default async function (p, expect) {
  await p
    .context()
    .grantPermissions(['clipboard-read', 'clipboard-write'])
    .catch(() => {});
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const tag = await p.evaluate(() => document.getElementById('buildTag').textContent);
  expect(/^Build \S+/.test(tag) && !/^Build local/.test(tag), `feedback: the menu names the build (${tag})`);

  // save to a file from the menu, play on, and load the file: the run comes back as it was
  const before = await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.res.timber = 77;
    return { t: st.t, timber: st.res.timber };
  });
  await p.click('#menuBtn');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#fileSaveBtn')]);
  const file = await dl.path(),
    body = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(
    body.tidefallSave === 1 && body.build && body.build.sha && typeof body.data === 'string',
    'feedback: the file carries the build and the run',
  );
  expect(
    /^tidefall-.*-\d+m-.*\.json$/.test(dl.suggestedFilename()),
    `feedback: the file is named for the map, the time and the build (${dl.suggestedFilename()})`,
  );
  // the game runs on while the file is made, so what to expect back is what the file holds
  Object.assign(
    before,
    await p.evaluate(data => {
      const s = window.__tidefall.S.deserialize(data);
      return { t: s.t, timber: s.res.timber };
    }, body.data),
  );
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.res.timber = 3;
    st.t += 500;
  });
  await p.setInputFiles('#runFile', file);
  await until(p, b => Math.abs(window.__tidefall.st.t - b.t) < 1, before);
  const after = await p.evaluate(() => ({ t: window.__tidefall.st.t, timber: window.__tidefall.st.res.timber }));
  expect(
    Math.abs(after.t - before.t) < 1 && Math.abs(after.timber - before.timber) < 0.5 && before.timber > 50,
    `feedback: loading the file brings the run back (${JSON.stringify(before)} to ${JSON.stringify(after)})`,
  );
  await p.setInputFiles('#runFile', { name: 'junk.json', mimeType: 'application/json', buffer: Buffer.from('{"not":"a run"}') });
  await until(p, () => /will not load/.test(document.getElementById('toasts').textContent));
  expect(
    await p.evaluate(() => /will not load/.test(document.getElementById('toasts').textContent)),
    'feedback: a file that is not a run says so',
  );

  // an error the game meets is kept for the report, and the player hears once that a report helps
  // (a thrown error would fail the check itself, so this hands one to the same keeper the page's error listener uses)
  await p.evaluate(() => {
    window.TIDEFALL_ERRORS.push({ msg: 'test error from check-feedback', where: 'view.js:9', at: Date.now() });
    window.TIDEFALL_ON_ERROR();
  });
  await until(p, () => /Send feedback/.test(document.getElementById('toasts').textContent));
  expect(
    await p.evaluate(() => /Send feedback/.test(document.getElementById('toasts').textContent)),
    'feedback: an error brings one toast',
  );

  // the menu is solid, so a toast beneath it does not show through its words
  const bg = await p.evaluate(() => getComputedStyle(document.getElementById('menu')).backgroundColor);
  expect(/^rgb\(/.test(bg), `feedback: the menu's background is solid (${bg})`);
  // Send feedback: the game stops, typing goes into the box and not to the camera or the speed keys
  await p.click('#menuBtn');
  await p.click('#feedBtn');
  await until(p, () => document.getElementById('feedVeil').classList.contains('show'));
  const t0 = await p.evaluate(() => window.__tidefall.st.t);
  await p.click('#feedText');
  await p.keyboard.type('At 2:00 I pressed w and 3 to test');
  const typed = await p.evaluate(() => document.getElementById('feedText').value);
  expect(typed === 'At 2:00 I pressed w and 3 to test', `feedback: typing lands in the box (${typed})`);
  await p.click('#feedCopy');
  await until(p, () => document.getElementById('feedNote').textContent.length > 0);
  // headless Chrome may refuse the clipboard: then the report is shown in the box to copy by hand. Either is fine.
  const rep = await p.evaluate(async () => {
    const box = document.getElementById('feedText').value;
    if (/Playtest report/.test(box)) return box;
    try {
      return await navigator.clipboard.readText();
    } catch (e) {
      return '';
    }
  });
  expect(/\*\*Playtest report\*\* · build/.test(rep), 'feedback: the report names the build');
  expect(/What happened: At 2:00 I pressed w and 3/.test(rep), 'feedback: the report has what the player wrote');
  expect(/test error from check-feedback/.test(rep), 'feedback: the report carries the error');
  expect(rep.length <= 2000, `feedback: the report fits one Discord message (${rep.length})`);
  const t1 = await p.evaluate(() => window.__tidefall.st.t);
  expect(t1 === t0, `feedback: the game is paused while writing (${t0} to ${t1})`);
  await p.screenshot({ path: 'feedback.png' });
  await p.click('#feedClose');
  expect(
    !(await p.evaluate(() => document.getElementById('feedVeil').classList.contains('show'))),
    'feedback: Back to the island closes it',
  );
}
