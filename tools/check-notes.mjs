// Browser check: drawing never writes to the rules' state. The interface keeps its own notes (notices already shown, whether
// the score was recorded) beside the game, not in it, and a save carries them so a reload does not show a notice again.
import { buildAll } from './check-reload.mjs';
import { frames, hud } from './wait.mjs';

export default async function (p, expect) {
  await buildAll(p);
  await p.click('#pauseBtn');
  await frames(p, 2);
  // a colony full of firsts no notice has spoken of yet: the next HUD pass finds them
  const before = await p.evaluate(() => {
    const T = window.__tidefall;
    for (const k of Object.keys(T.notes.miles)) delete T.notes.miles[k];
    return T.S.serialize(T.st);
  });
  await hud(p, 3);
  // and the rest of what a player does that draws without playing: choosing a site, its card, the colony screen
  await p.evaluate(() => {
    const T = window.__tidefall;
    const b = T.st.bld.find(b => b.type !== 'pad');
    T.select(b.tile);
    T.screen(b.tile);
  });
  await hud(p, 3);
  await frames(p, 5);
  const after = await p.evaluate(() => {
    const T = window.__tidefall;
    return { text: T.S.serialize(T.st), miles: Object.keys(T.notes.miles), inState: 'miles' in T.st || 'scored' in T.st };
  });
  expect(after.miles.includes('steel'), `the HUD noticed the first steel, in its own notes (${after.miles.join(' ')})`);
  expect(!after.inState, 'the rules hold no interface notes');
  if (after.text !== before) {
    const a = JSON.parse(before),
      b = JSON.parse(after.text),
      diff = Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    expect(false, `drawing, paused, left the rules' state as it was (these changed: ${diff.join(' ')})`);
  } else expect(true, "drawing, paused, left the rules' state as it was");
  // a save carries the notes, and a reload keeps them: the first steel is not announced twice
  await p.evaluate(() => window.__tidefall.save());
  await p.reload();
  await p.waitForFunction(() => window.__tidefall && window.__tidefall.frames > 2);
  await hud(p, 2);
  const back = await p.evaluate(() => ({
    steel: !!window.__tidefall.notes.miles.steel,
    toast: [...document.querySelectorAll('#toasts .toast')].some(el => /First steel/.test(el.innerText)),
  }));
  expect(back.steel && !back.toast, `a reload keeps the notes, and says nothing of the first steel again (${JSON.stringify(back)})`);
}
