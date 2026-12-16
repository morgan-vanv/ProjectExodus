// Keep the same WebGL context alive. A page reload would hide leaked GPU
// resources. The empty colony stays still until the first habitat is built.
export default async function (page, expect) {
  await page.click('#beginBtn');
  await page.click('#mapGo');
  const samples = [];
  for (let i = 0; i < 5; i++) {
    const start = await page.evaluate(() => {
      const game = window.__tidefall,
        old = game.st;
      game.newGame(9817, 'archipelago');
      if (game.st === old || game.st.seed !== 9817 || game.st.map !== 'archipelago') throw new Error('The test world was not replaced');
      return game.frames;
    });
    // Three allocates buffers on first render. Let the new scene draw before
    // comparing it to the previous map, including its initial shadow pass.
    await page.waitForFunction(frame => window.__tidefall.frames >= frame + 3, start);
    samples.push(
      await page.evaluate(() => {
        const { geometries, textures, calls } = window.__tidefall.perf();
        return { geometries, textures, calls };
      }),
    );
  }
  console.log('Repeated archipelago builds', samples);
  expect(
    samples.every(s => s.calls > 0),
    'each replacement submits draws',
  );
  for (const resource of ['geometries', 'textures']) {
    // Allow the first build to warm shared caches. Later identical scenes
    // should stay within the high-water mark of the first two.
    const counts = samples.map(s => s[resource]);
    if (
      !expect(
        counts.every(n => Number.isInteger(n) && n > 0),
        'renderer reports ' + resource,
      )
    )
      continue;
    const limit = Math.max(counts[0], counts[1]);
    expect(
      counts.slice(2).every(n => n <= limit),
      resource + ' grew across identical worlds (' + counts.join(', ') + ')',
    );
  }
}
