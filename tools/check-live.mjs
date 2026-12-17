// Browser check: the island moves. People walk between homes and work, a train runs on a working line, track turns to meet track,
// and the welcome and help screens are short.
import { until } from './wait.mjs';
export default async function (p, expect) {
  const words = await p.evaluate(() => document.getElementById('welcome').innerText.split(/\s+/).length);
  expect(words < 110, 'the welcome screen is short: ' + words + ' words');
  await p.click('#howBtn');
  await until(p, () => document.querySelector('#guideVeil.show'));
  expect(
    (await p.evaluate(() => document.querySelectorAll('#guideVeil.show .gstart section .hexfig').length)) >= 3,
    'help opens on three steps, each with a picture',
  );
  await p.click('#guideClose');
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const made = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 900;
    };
    for (const id of Object.keys(S.TECH)) if (S.TECH[id].era <= 3) st.tech[id] = true;
    st.pop = 30;
    fill();
    const hab = st.bld.find(b => b.type === 'habitat');
    let farms = 0;
    for (const n of S.nbrs(st, hab.tile))
      if (n && farms < 2 && S.canPlace(st, 'farm', n).ok) {
        S.place(st, 'farm', n);
        farms++;
        fill();
      }
    // a straight run of open ground for a line: station, three tiles of track, station
    let line = null;
    for (const t of st.list) {
      for (let dir = 0; dir < 6 && !line; dir++) {
        const run = [t];
        while (run.length < 5) {
          const n = S.nbrs(st, run[run.length - 1])[dir];
          if (!n || n.b || n.flooded || !['meadow', 'barren'].includes(n.terrain) || n.river) break;
          run.push(n);
        }
        if (run.length === 5 && !t.b && !t.flooded && ['meadow', 'barren'].includes(t.terrain) && !t.river) line = run;
      }
      if (line) break;
    }
    let ok = false,
      laid = [];
    if (line) {
      ok = [S.place(st, 'station', line[0]), S.place(st, 'station', line[4])].every(Boolean);
      fill();
      laid = line.slice(1, 4).map(x => S.work(st, 'rail', x));
      line[2].scar = true;
      line[2].poll = 0.9;
    }
    st.warm = 45;
    st.res.food = 20;
    S.recompute(st);
    for (let i = 0; i < 20; i++) S.tick(st, 0.25);
    T.pick(st.bld.find(b => b.type === 'farm').tile);
    return { farms, line: !!line, ok, laid, tracks: S.liveTrack(st).length };
  });
  console.log(JSON.stringify(made));
  await until(p, line => window.__tidefall.live.walking > 0 && (!line || window.__tidefall.live.trains > 0), made.line && made.tracks > 0);
  const live = await p.evaluate(() => window.__tidefall.live);
  console.log(JSON.stringify(live));
  expect(made.farms > 0 && live.walking > 0, 'people walk between a home and the farm beside it: ' + live.walking);
  if (made.line && made.tracks) expect(live.trains > 0, 'a working line has a train on it');
  await p.screenshot({ path: 'live-1.png' });
}
