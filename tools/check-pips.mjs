// Inspect the live instance buffer. Draw counts alone cannot catch stale slots after
// a level change, a demolition or a replacement in the same WebGL context.
export const seed = 3645;
export default async function (page, expect) {
  await page.click('#beginBtn');
  await page.click('#mapGo');
  const errors = await page.evaluate(async () => {
    const game = window.__tidefall,
      { st, S } = game,
      frame = () => new Promise(resolve => requestAnimationFrame(resolve)),
      marks = () => game.st.list[0].v.decor.parent.getObjectByName('site levels'),
      errors = [];
    game.settle();
    S.devMode(st, true);
    S.devUnlock(st);
    const home = st.bld[0],
      boat = S.place(
        st,
        'boat',
        st.list.find(t => S.canPlace(st, 'boat', t).ok),
      );
    if (!home || !boat) return ['could not place a home and a boat'];
    await frame();
    const mesh = marks();
    if (!mesh?.isInstancedMesh || game.census().pips !== 1) return ['site levels must share one visible batch'];
    const check = async (step, total) => {
      await frame();
      if (mesh.count !== total) errors.push(step + ' has ' + mesh.count + ' level marks, expected ' + total);
      const data = mesh.instanceMatrix.array;
      let slot = 0;
      for (const b of st.bld) {
        const t = b.tile;
        for (let i = 0; i < b.level; i++) {
          const a = 2.1 + (i - (b.level - 1) / 2) * 0.3,
            at = slot++ * 16 + 12,
            dx = data[at] - t.x - Math.cos(a) * 0.8,
            dz = data[at + 2] - t.z - Math.sin(a) * 0.8,
            dy = b === boat ? 0 : data[at + 1] - t.v.decor.position.y - 0.04;
          if (!(Math.hypot(dx, dy, dz) < 1e-5)) errors.push(step + ' misplaced a mark at ' + b.type);
        }
      }
    };
    await check('placement', 2);
    S.upgrade(st, home.tile);
    await check('block', 3);
    S.upgrade(st, home.tile);
    await check('tower', 4);
    S.wreckTile(st, home.tile);
    await check('wreck', 4);
    S.rebuild(st, home.tile);
    await check('rebuild', 4);
    S.demolish(st, home);
    await check('demolition', 1);
    const boatY = mesh.instanceMatrix.array[13];
    await frame();
    await frame();
    if (mesh.instanceMatrix.array[13] === boatY) errors.push('the boat mark did not move with the water');
    document.querySelector('#pauseBtn').click();
    await frame();
    const version = mesh.instanceMatrix.version;
    await frame();
    if (mesh.instanceMatrix.version !== version) errors.push('unchanged marks uploaded while paused');
    let disposed = false;
    mesh.addEventListener('dispose', () => (disposed = true));
    game.newGame(9817, 'archipelago');
    await frame();
    if (!disposed || marks() === mesh || marks().count || marks().visible) errors.push('marks survived a map replacement');
    return errors;
  });
  for (const error of errors) expect(false, error);
}
