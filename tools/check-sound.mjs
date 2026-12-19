// Browser check: every cue the page asks for exists (a missing one is silent, as the rebuild was from 15 to 17 December
// 2026); the menu has a slider for each sound bus; a slider sets its bus, is kept over a reload, and sound off silences all;
// each bus has its own mute, which silences it alone, keeps its slider, and is kept over a reload.
// The music: each vibe, rendered offline, makes sound and never clips; the vibe button cycles them and is kept; the music
// starts with the colony.
import { readFileSync } from 'fs';
import { until } from './wait.mjs';

export default async function (p, expect) {
  const view = readFileSync(new URL('../src/view.js', import.meta.url), 'utf8');
  const wanted = [...new Set([...view.matchAll(/snd\('(\w+)'/g)].map(m => m[1]))];
  const cues = await p.evaluate(() => window.Sound.CUES);
  const missing = wanted.filter(c => !cues.includes(c));
  expect(
    wanted.length > 5 && !missing.length,
    `every cue the page asks for exists (${wanted.length} asked; missing: ${missing.join(', ')})`,
  );

  // every event in the rules has its own sound, and every sound, rendered offline, is heard and does not clip
  const evs = await p.evaluate(() => Object.keys(window.__tidefall.S.EVENTS));
  const noCue = evs.filter(id => !cues.includes(id));
  expect(evs.length > 10 && !noCue.length, `every event has its own sound (${evs.length} events; without one: ${noCue.join(', ')})`);
  const heardAll = await p.evaluate(async () => {
    const names = window.Sound.CUES,
      { b, times } = await window.Sound.renderCues(names, 0.6),
      L = b.getChannelData(0),
      sr = b.sampleRate;
    return names.map((n, i) => {
      const end = i + 1 < times.length ? times[i + 1] : b.duration;
      let peak = 0;
      for (let k = Math.floor(times[i] * sr); k < Math.floor(end * sr); k++) peak = Math.max(peak, Math.abs(L[k]));
      return [n, +peak.toFixed(3)];
    });
  });
  // clipping is a peak at full scale. The cues with noise in them start it at a random place, so their peaks move from render to
  // render (the storm's between 0.96 and 0.99): a line at 0.95 failed them at random (#120)
  const quiet = heardAll.filter(([, pk]) => pk < 0.02 || pk >= 1);
  expect(!quiet.length, `every sound is heard and none clips (${JSON.stringify(quiet)})`);

  // what an event does to the sound: a storm brings rain and wind and muffles the music; whales waiting send calls
  const storm = await p.evaluate(() => (window.Sound.setWorld(0, 'storm', 'whales'), window.Sound.worldNow()));
  expect(
    storm.beds.rain > 0 && storm.beds.wind > 0 && storm.music.muffle > 0 && storm.music.whales > 0,
    `a storm, with whales waiting, is heard in the ambience and the music (${JSON.stringify(storm)})`,
  );
  const clear = await p.evaluate(() => (window.Sound.setWorld(0, null, null), window.Sound.worldNow()));
  expect(clear.beds.rain === 0 && clear.music.muffle === 0, 'and clear weather lets it go');

  const sliders = await p.evaluate(() => [...document.querySelectorAll('#sndLevels input')].map(r => r.dataset.bus));
  const buses = await p.evaluate(() => window.Sound.BUSES);
  expect(sliders.join() === buses.join(), `a slider for each bus (${sliders.join()} for ${buses.join()})`);

  // the world picks the vibe by the warming: Garden, then Drift as the weather turns, then Storm past No return
  const stages = await p.evaluate(() => [0, 19, 20, 45, 60, 90].map(w => window.Sound.stageOf(w)).join());
  expect(stages === 'garden,garden,drift,drift,storm,storm', `the world's stages follow the warming (${stages})`);

  // every vibe makes sound, and none clips, from a well world to a ruined one
  for (const [v, w] of [...(await p.evaluate(() => window.Sound.VIBES)).map(v => [v, 0]), ['storm', 80], ['drift', 59]]) {
    const r = await p.evaluate(
      async ([v, w]) => {
        const L = (await window.Sound.render(v, 8, w)).getChannelData(0); // 8 s is a few chords: enough to hear it, and half the render of 14
        let peak = 0,
          sum = 0;
        for (const x of L) {
          peak = Math.max(peak, Math.abs(x));
          sum += x * x;
        }
        return { peak, rms: Math.sqrt(sum / L.length) };
      },
      [v, w],
    );
    expect(r.rms > 0.01 && r.peak < 0.9, `the ${v} vibe at warming ${w} makes sound and does not clip (${JSON.stringify(r)})`);
  }

  await p.evaluate(() => (window.TIDEFALL_MUSIC = true)); // the checks have no ears, so music waits to be asked for
  await p.click('#beginBtn');
  expect(await until(p, () => window.Sound.musicSteps() > 0), 'the music starts on the title screen, at the first click');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.click('#menuBtn');
  const fx = '#sndLevels input[data-bus="fx"]';
  await p.locator(fx).fill('30');
  expect((await p.evaluate(() => window.Sound.level('fx'))) === 0.3, 'the effects slider sets the effects level');
  expect(!(await p.evaluate(() => document.getElementById('menu').hidden)), 'setting a slider leaves the menu open');

  expect(await until(p, () => window.Sound.musicSteps() > 0), 'the music starts with the colony');
  // the living island: what is near the middle of the view is heard, each kind at most at full strength
  await until(p, () => Object.keys(window.Sound.near()).length > 0);
  const nearBy = await p.evaluate(() => window.Sound.near());
  const kinds = Object.keys(nearBy);
  expect(
    kinds.length >= 2 && kinds.every(k => nearBy[k][0] > 0 && nearBy[k][0] <= 1 && Math.abs(nearBy[k][1]) <= 1),
    `the island near the camera is heard (${JSON.stringify(nearBy)})`,
  );

  // a threshold passed: the music steps back so the moment is heard, then comes back
  await p.evaluate(() => window.Sound.play('threshold'));
  expect(await until(p, () => window.Sound.dip() < 0.5), 'the music dips under a threshold');
  expect(await until(p, () => window.Sound.dip() > 0.9, null, 15000), 'and comes back after it');

  // the interface plays in the music's key: a struck bar in the scale the music is in, not a beep over it
  const k = await p.evaluate(() => window.Sound.key());
  expect(k.root >= 40 && k.root <= 70 && !!k.mode, `the interface takes the music's key (${JSON.stringify(k)})`);
  const vibe0 = await p.evaluate(() => window.Sound.vibe());
  await p.click('#vibeBtn');
  const vibe1 = await p.evaluate(() => window.Sound.vibe());
  expect(
    vibe1 !== vibe0 && (await p.textContent('#vibeBtn')) === (await p.evaluate(() => window.Sound.vibeName())),
    `the vibe button moves to the next vibe (${vibe0} to ${vibe1})`,
  );
  expect(!(await p.evaluate(() => document.getElementById('menu').hidden)), 'and leaves the menu open');

  // the level is heard on a curve: 30% along is 9% as loud
  await p.evaluate(() => window.Sound.play('place'));
  const heard = await until(p, () => Math.abs((window.Sound.gains().fx ?? -1) - 0.09) < 0.005);
  expect(heard, `the effects bus plays at the slider's level (${JSON.stringify(await p.evaluate(() => window.Sound.gains()))})`);

  // a bus's own mute: silences that bus only, leaves its slider where it was
  await p.click('#sndLevels [data-mute="music"]');
  const musicOff = await until(p, () => window.Sound.gains().music < 0.001 && window.Sound.gains().fx > 0.08);
  expect(
    musicOff && (await p.evaluate(() => window.Sound.busOff('music') && !window.Sound.busOff('fx'))),
    `the music's mute silences the music and nothing else (${JSON.stringify(await p.evaluate(() => window.Sound.gains()))})`,
  );
  expect(
    (await p.getAttribute('#sndLevels [data-mute="music"]', 'aria-pressed')) === 'true' &&
      (await p.evaluate(() => window.Sound.level('music'))) > 0,
    'its button shows it, and the slider keeps its level',
  );
  expect(!(await p.evaluate(() => document.getElementById('menu').hidden)), 'and the menu stays open');

  await p.click('#muteBtn');
  const off = await until(p, () => window.Sound.gains().master < 0.001);
  expect(off && (await p.evaluate(() => window.Sound.muted())), 'sound off silences everything');
  expect((await p.textContent('#muteBtn')) === 'Sound off', 'and the button says so');

  await p.reload();
  await p.waitForFunction(() => window.Sound && document.querySelector('#sndLevels input'));
  const kept = await p.evaluate(() => ({
    fx: document.querySelector('#sndLevels input[data-bus="fx"]').value,
    muted: window.Sound.muted(),
    musicOff: window.Sound.busOff('music') && document.querySelector('[data-mute="music"]').getAttribute('aria-pressed') === 'true',
    fxOff: window.Sound.busOff('fx'),
    vibe: window.Sound.vibe(),
  }));
  expect(
    kept.fx === '30' && kept.muted && kept.musicOff && !kept.fxOff && kept.vibe === vibe1,
    `a reload keeps the levels, each bus's mute, sound off and the vibe (${JSON.stringify(kept)})`,
  );
  expect(!(await p.evaluate(() => window.Sound.asked().length)), 'no cue was asked for that does not exist');
}
