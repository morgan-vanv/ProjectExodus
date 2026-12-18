// A run tape: the run as it stood when the tape began, and every call that changed it, each stamped with the number of
// steps the world had taken before it. The rules give the same world from the same start and the same calls (the
// fingerprints prove it), so a tape a few tens of kilobytes long plays a whole playtest back exactly.
// It also keeps the interface trail (what the player clicked and pressed, with the clock time) so a transcript of the
// session can be laid beside the game. Nothing here decides a rule: it only records and replays calls to the rules.
(function (G) {
  // Every call to the rules that can change a run. A reader is never on this list: replaying it would change nothing.
  const ACTS = [
    'settle',
    'place',
    'upgrade',
    'demolish',
    'consume',
    'burnOff',
    'work',
    'buyMachine',
    'scrapPlatform',
    'rebuild',
    'commission',
    'launch',
    'trade',
    'resolveDilemma',
    'giveRenown',
    'salvage',
    'setPriority',
    'setKeep',
    'takeUp',
    'queueResearch',
    'seedClouds',
    'nudgeStar',
    'devMode',
    'devSafe',
    'devUnlock',
    'devFill',
    'devFinish',
    'devEvent',
  ];
  const STEP = 0.25; // the page always steps the world a quarter of a second at a time
  const CHECK = 240; // a fingerprint every game minute, so a replay that drifts says where
  const UI_MAX = 20000; // the trail stops growing here: a tape stays small enough to attach to a Discord post

  // A short fingerprint of a run's saved form (FNV-1a), the same in Node and in the page.
  function hash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }
  // Checks play a calm island: nothing of the game's own choosing happens. Kept here, so a replay of a check is calm too.
  function calm(st) {
    if (st.ev && !st.ev.pending && !st.ev.active && !st.ev.then && !st.dilemma) st.ev.next = 1e9;
    if (st.star && st.star.ti < 0) st.star.next = 1e9; // and no star falls unless a check drops one
  }
  // A call's arguments as plain data: a tile by its number, a site by its tile's number, anything else as it is.
  function enc(st, a) {
    if (a && typeof a === 'object') {
      if (typeof a.i === 'number' && st.list[a.i] === a) return { t: a.i };
      if (a.tile && st.bld.includes(a)) return { b: a.tile.i };
    }
    return a === undefined ? null : JSON.parse(JSON.stringify(a));
  }
  function dec(st, a) {
    if (a && typeof a === 'object' && !Array.isArray(a)) {
      if (typeof a.t === 'number' && Object.keys(a).length === 1) return st.list[a.t];
      if (typeof a.b === 'number' && Object.keys(a).length === 1) return st.list[a.b].b;
    }
    return a;
  }
  function begin(S, st, info) {
    const start = S.serialize(st);
    return {
      tidefallTape: 1,
      build: (info && info.build) || null,
      calm: !!(info && info.calm),
      began: new Date().toISOString(),
      wall0: Date.now(),
      start,
      startHash: hash(start),
      n: 0, // steps taken since the start
      acts: [], // [step, name, ...arguments]
      checks: [], // [step, fingerprint]
      ui: [], // [step, seconds since the tape began, what]
    };
  }

  // Recording: the rules' calls are wrapped once; each call on the run being taped goes on the tape.
  // `lock` stops the player changing a run while a tape plays it back.
  const R = { tape: null, st: null, lock: false, S: null };
  function install(S) {
    if (R.S) return;
    R.S = S;
    for (const name of ACTS) {
      const f = S[name];
      S[name] = function (st, ...args) {
        if (R.lock) return name === 'place' ? null : false;
        if (R.tape && st === R.st) R.tape.acts.push([R.tape.n, name, ...args.map(a => enc(st, a))]);
        return f.call(this, st, ...args);
      };
    }
    const tick = S.tick;
    S.tick = function (st, dt) {
      const out = tick.call(this, st, dt);
      if (R.tape && st === R.st && !R.lock) {
        const T = R.tape;
        T.n++;
        if (T.n % CHECK === 0) T.checks.push([T.n, hash(S.serialize(st))]);
      }
      return out;
    };
  }
  function record(S, st, info) {
    install(S);
    R.st = st;
    R.tape = begin(S, st, info);
    return R.tape;
  }
  // Carry on a tape for a run that came back from the browser's save, if the tape was saved with it.
  function resume(S, st, tape, savedHash) {
    install(S);
    if (!tape || tape.tidefallTape !== 1 || tape.savedHash !== savedHash) return record(S, st);
    R.st = st;
    R.tape = tape;
    return tape;
  }
  function stop() {
    R.tape = null;
    R.st = null;
  }
  function note(what) {
    const T = R.tape;
    if (!T || T.ui.length >= UI_MAX) return;
    T.ui.push([T.n, Math.round((Date.now() - T.wall0) / 100) / 10, String(what).slice(0, 80)]);
  }

  // Playback: a fresh copy of the start, stepped forward with the recorded calls in their places.
  function player(S, tape) {
    const P = { tape, st: null, n: 0, k: 0, drift: null, at: 0 };
    P.reset = () => {
      P.st = S.deserialize(tape.start);
      P.n = 0;
      P.k = 0;
      P.at = 0;
      P.drift = null;
      return P.st;
    };
    // the calls due before the next step; true if one was made
    P.acts = () => {
      let did = false;
      while (P.k < tape.acts.length && tape.acts[P.k][0] <= P.n) {
        const [, name, ...args] = tape.acts[P.k++];
        const was = R.lock;
        R.lock = false;
        try {
          S[name](P.st, ...args.map(a => dec(P.st, a)));
        } finally {
          R.lock = was;
        }
        did = true;
      }
      return did;
    };
    P.step = () => {
      P.acts();
      if (P.done()) return false;
      if (tape.calm) calm(P.st);
      const was = R.lock;
      R.lock = false;
      const keep = R.tape;
      R.tape = null;
      try {
        S.tick(P.st, STEP);
      } finally {
        R.lock = was;
        R.tape = keep;
      }
      P.n++;
      while (P.at < tape.checks.length && tape.checks[P.at][0] <= P.n) {
        const [n, h] = tape.checks[P.at++];
        if (n === P.n && !P.drift && hash(S.serialize(P.st)) !== h) P.drift = n;
      }
      return true;
    };
    P.done = () => P.n >= tape.n && P.k >= tape.acts.length;
    // Straight to a step, without drawing: back to the start first if it lies behind.
    P.seek = n => {
      if (n < P.n) P.reset();
      while (P.n < n && !P.done()) {
        P.step();
        P.st.events.length = 0;
      }
      P.acts();
    };
    P.reset();
    return P;
  }
  // The whole tape, start to end, with nothing drawn: the fingerprint it ends on and where it first drifted, if it did.
  function replay(S, tape) {
    const P = player(S, tape);
    while (!P.done()) {
      P.step();
      P.st.events.length = 0;
    }
    return { st: P.st, drift: P.drift, end: hash(S.serialize(P.st)) };
  }
  // The fingerprint of where the recorded run stands now, for a tape to carry at its end.
  function seal(S, st, tape) {
    tape.endHash = hash(S.serialize(st));
    tape.ended = new Date().toISOString();
    return tape;
  }

  G.Tape = { ACTS, STEP, CHECK, hash, calm, record, resume, stop, note, player, replay, seal, R };
})(typeof globalThis !== 'undefined' ? globalThis : window);
