// Waits for the browser checks. A check waits for the thing it expects, not for a length of time: a fixed wait is too
// long on a fast machine and too short on a busy one, and the suite pays for every one of them.

// Wait until fn(arg) is true in the page, for up to ms. Says whether it came. A check expects on what it reads next, so
// running out of time here is not itself a failure: the expect that follows says what was missing.
export const until = (p, fn, arg, ms = 8000) =>
  p.waitForFunction(fn, arg, { timeout: ms, polling: 50 }).then(
    () => true,
    () => {
      // WAIT_TRACE=1 says which waits ran out: each one is time the suite spent for nothing
      if (process.env.WAIT_TRACE) console.error('ran out of time waiting for: ' + String(fn).replace(/\s+/g, ' ').slice(0, 160));
      return false;
    },
  );

// Wait for the game to draw n more frames. For a check that something did NOT happen, and for the page to catch up with
// a change made straight to the rules (the HUD and the map redraw on the next frame).
export const frames = (p, n = 3) =>
  p.evaluate(
    n =>
      new Promise(r => {
        const T = window.__tidefall,
          end = T.frames + n,
          go = () => (T.frames >= end ? r() : requestAnimationFrame(go));
        go();
      }),
    n,
  );

// Wait for the HUD to be drawn afresh n times (it is redrawn four times a second of play, paused or not): for a check
// that changes the rules straight and then reads the bar, the drawer or a panel.
export const hud = (p, n = 2) =>
  p.evaluate(n => window.__tidefall.huds + n, n).then(end => until(p, end => window.__tidefall.huds >= end, end));

// Wait for the game's clock to move on by secs: for a check that needs the rules to run for a while (a home to fill, a
// price to settle). The clock follows the frames, so this is the same game time on any machine.
export const clock = (p, secs) =>
  p
    .evaluate(() => window.__tidefall.st.t)
    .then(t0 => p.waitForFunction(end => window.__tidefall.st.t >= end, t0 + secs, { polling: 50, timeout: 30000 }))
    .then(
      () => true,
      () => false,
    );

// Wait until the text of the elements that match sel (joined with ' | ', spaces squeezed) matches the pattern re.
export const shows = (p, sel, re, ms) =>
  until(
    p,
    ([sel, src]) => new RegExp(...src).test([...document.querySelectorAll(sel)].map(e => e.innerText.replace(/\s+/g, ' ')).join(' | ')),
    [sel, [re.source, re.flags]],
    ms,
  );

// Wait until the card of the tile at index i says what is wanted, choosing the tile afresh each time: the card is
// written when a tile is chosen, so a change in the rules shows on it only when it is chosen again.
export const cardSays = (p, i, re, ms) =>
  until(
    p,
    ([i, src]) => {
      const T = window.__tidefall;
      T.select(T.st.list[i]);
      return new RegExp(...src).test(document.getElementById('insp').innerText.replace(/\s+/g, ' '));
    },
    [i, [re.source, re.flags]],
    ms,
  );

// Wait until the camera has come to rest: the point it looks at has not moved for a few frames.
export const still = (p, ms) =>
  until(
    p,
    () => {
      const T = window.__tidefall,
        k = T.cam.target.x.toFixed(3) + ',' + T.cam.target.z.toFixed(3),
        w = window.__still;
      if (!w || w.k !== k) return !(window.__still = { k, f: T.frames });
      return T.frames >= w.f + 3;
    },
    null,
    ms,
  );
