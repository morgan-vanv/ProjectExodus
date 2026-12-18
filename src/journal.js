  // ---------- the journal: everything the colony has been told, kept for the whole run (#119) ----------
  // Built into view.js where it says /*JOURNAL*/, so it shares the page's helpers; kept in its own file so the notices can
  // change without touching the parts of view.js that draw the island.
  // Each line has its game time, its kind (the world, the colony, research, events), its tone, and the tile it is about, if
  // any, for Show me. The lines live in the interface's notes, so they are saved with the run.
  const JOURNAL = {
    keep: 500,
    kinds: [
      ['all', 'All'],
      ['world', 'World'],
      ['colony', 'Colony'],
      ['research', 'Research'],
      ['events', 'Events'],
    ],
  };
  let jrnFilter = 'all',
    jrnSig = '';
  const jrnLines = () => notes.journal || (notes.journal = []),
    jrnOpen = () => !$('jrn').hidden,
    jrnUnread = () => Math.max(0, (notes.jrnN || 0) - (notes.jrnSeen || 0));
  // Add a line. The same words again straight after count up on the line before instead of filling the page.
  function journal(text, kind, tone, tile) {
    const J = jrnLines(),
      last = J[J.length - 1],
      t = st && st.landed ? Math.round(st.t) : -1;
    if (last && last.text === text) {
      last.n = (last.n || 1) + 1;
      last.t = t;
    } else {
      J.push({ t, k: kind || 'colony', tone: tone || '', text, ti: tile ? tile.i : -1 });
      if (J.length > JOURNAL.keep) J.splice(0, J.length - JOURNAL.keep);
      notes.jrnN = (notes.jrnN || 0) + 1;
    }
    if (jrnOpen()) notes.jrnSeen = notes.jrnN;
    jrnDraw();
  }
  // A fresh run, or one carried on: the journal is whatever its notes hold.
  function jrnReset() {
    jrnSig = '';
    if (notes.jrnSeen === undefined) notes.jrnSeen = notes.jrnN || 0;
    jrnDraw();
  }
  function jrnDraw() {
    const n = jrnUnread();
    $('jrnN').hidden = !n;
    $('jrnN').textContent = n > 99 ? '99+' : n;
    if (!jrnOpen()) return;
    const J = jrnLines(),
      sig = J.length + '|' + (J.length && J[J.length - 1].n) + '|' + jrnFilter;
    if (sig === jrnSig) return;
    jrnSig = sig;
    $('jrnTabs').innerHTML = JOURNAL.kinds
      .map(([k, name]) => `<button data-k="${k}" class="${k === jrnFilter ? 'on' : ''}" aria-pressed="${k === jrnFilter}">${name}</button>`)
      .join('');
    const shown = J.filter(e => jrnFilter === 'all' || e.k === jrnFilter);
    put('jrnList').innerHTML = shown.length
      ? shown
          .slice()
          .reverse() // newest first: the panel is opened to see what just happened
          .map(
            e =>
              `<li class="${e.k} ${e.tone}"><time>${e.t >= 0 ? fmtT(e.t) : ''}</time><span>${kindMark(e.k)}${esc(e.text)}${e.n > 1 ? ` <i>×${e.n}</i>` : ''}</span>${
                e.ti >= 0 ? `<button class="go" data-ti="${e.ti}" title="Show me">›</button>` : ''
              }</li>`,
          )
          .join('')
      : '<li class="none">Nothing yet.</li>';
  }
  function jrnToggle(on) {
    on = on === undefined ? !jrnOpen() : on;
    $('jrn').hidden = !on;
    $('jrnBtn').setAttribute('aria-expanded', on);
    if (on) {
      notes.jrnSeen = notes.jrnN || 0;
      jrnSig = '';
      $('jrnList').scrollTop = 0;
    }
    jrnDraw();
  }
  $('jrnBtn').onclick = () => {
    snd('tick');
    jrnToggle();
  };
  $('jrnX').onclick = () => jrnToggle(false);
  $('jrn').addEventListener('click', e => {
    const k = e.target.closest('[data-k]'),
      go = e.target.closest('[data-ti]');
    if (k) {
      jrnFilter = k.dataset.k;
      jrnDraw();
    } else if (go) {
      const t = st.list[+go.dataset.ti];
      if (t) fly(t);
    }
  });
