// Pictures of the game to look at, kept instead of throwaway tools/zz-*.mjs capture scripts. Each lands in shots/.
//   npm run shot                       every scene
//   npm run shot -- island research    only these
//   npm run shot -- tree               a word that names no scene runs that browser check (check-tree.mjs) at full resolution
//   TOUCH=1 npm run shot -- colony     as a phone on its side; W and H set the window, as for the checks
// Scenes draw every pixel (FULL=1), unlike the checks; SKETCH=1 draws them at the checks' cheap resolution instead.
// A new scene is one entry below: what to click or set, then a picture named after it.
import fs from 'fs';
import { launch, run, SHOTS } from './shot.mjs';
import { until, frames } from './wait.mjs';
import portrait from './portrait.mjs';

const begin = async p => {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await until(p, () => window.__tidefall.st.list.length > 0);
};
// The opening done by hand (first forest felled, first habitat up), camera on the landing.
const settled = async p => {
  await begin(p);
  await p.evaluate(() => {
    const t = window.__tidefall;
    t.settle();
    t.look(t.st.list[t.st.home], 25, 0.96);
  });
};
// Let the camera ease in and the water move before the picture.
const rest = p => frames(p, 30);

const SCENES = {
  // The title screen, as a player first sees it.
  title: async p => {
    await rest(p);
    await p.screenshot({ path: 'title.png' });
  },
  // The island map chooser.
  maps: async p => {
    await p.click('#beginBtn');
    await until(p, () => document.getElementById('mapGo')?.offsetParent);
    await rest(p);
    await p.screenshot({ path: 'maps.png' });
  },
  // The fixed island and camera that docs/rendering compares across builds (tools/portrait.mjs).
  island: Object.assign(async (p, expect) => portrait(p, expect), { seed: 3645 }),
  // The colony just after the opening, from the usual height.
  colony: async p => {
    await settled(p);
    await rest(p);
    await p.screenshot({ path: 'colony.png' });
  },
  // The research tree, with the first projects done.
  research: async p => {
    await settled(p);
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      for (const id of ['carpentry', 'mining', 'masonry', 'charcoal']) st.tech[id] = true;
      st.res.know = 60;
    });
    await p.keyboard.press('r');
    await until(p, () => document.querySelector('#techNodes .tnode'));
    await rest(p);
    await p.screenshot({ path: 'research.png' });
  },
};

const words = process.argv.slice(2),
  todo = words.length ? words : Object.keys(SCENES);
if (!process.env.SKETCH) process.env.FULL = '1';
const browser = await launch();
let bad = 0;
for (const w of todo) {
  const scene = SCENES[w],
    check = !scene && fs.readdirSync(new URL('.', import.meta.url)).find(f => f === `check-${w}.mjs`);
  if (!scene && !check) {
    console.log(`${w}: no such scene or check. Scenes: ${Object.keys(SCENES).join(', ')}`);
    bad++;
    continue;
  }
  // A scene plays its own island, from its name, the same each time; a check plays the island it always does.
  const failed = scene ? await run(browser, `scene-${w}`, { default: scene, seed: scene.seed }) : await run(browser, check);
  for (const f of failed) console.log('FAIL ' + f);
  console.log(`${w}: ${failed.length ? 'failed' : 'ok'}`);
  bad += failed.length > 0;
}
await browser.close();
console.log(`pictures in ${SHOTS}`);
process.exit(bad ? 1 : 0);
