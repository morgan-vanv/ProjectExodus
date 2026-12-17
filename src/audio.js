// Sound: every cue the game plays, and the levels the player sets. Kept apart from view.js so the sound can grow
// (music, a mood that follows the world, a cue for each event: issue #80) without the page's drawing code around it.
//
// Sound is mixed on buses, the way Godot mixes it, so the port can keep the same shape: effects and interface, music,
// and ambience (the sea, later the weather) each have their own level, under one master that is only on or off.
//
// A cue is a recipe of a few synthesized notes and hisses. Nothing is loaded from a file: the single-file build has
// to stay small, and the demo is for trying sounds, not shipping them.
(function (G) {
  const KEY = 'tidefall-audio',
    OLD_MUTE = 'tidefall-mute',
    BUSES = ['fx', 'music', 'amb'],
    LEVELS = { fx: 0.8, music: 0.6, amb: 0.6 },
    // the master is not a slider: the cues were made against a master of 0.5 at a level of 0.8
    MASTER = 0.32;
  let store = null;
  try {
    store = G.localStorage || null;
  } catch (e) {
    /* no storage */
  }
  const level = Object.assign({}, LEVELS);
  let muted = false;
  try {
    const saved = store && JSON.parse(store.getItem(KEY) || 'null');
    if (saved) {
      if (typeof saved.sea === 'number' && typeof saved.amb !== 'number') saved.amb = saved.sea; // the bus was called the sea
      for (const b of BUSES) if (typeof saved[b] === 'number') level[b] = Math.max(0, Math.min(1, saved[b]));
      muted = !!saved.muted;
    } else muted = !!store && store.getItem(OLD_MUTE) === '1';
  } catch (e) {
    /* a bad save means the defaults */
  }
  function save() {
    if (!store) return;
    try {
      store.setItem(KEY, JSON.stringify(Object.assign({ muted }, level)));
    } catch (e) {
      /* fine */
    }
  }

  let AC = null,
    noiseBuf = null;
  const bus = {};
  // A slider is heard on a curve: half way along should sound about half as loud, which a straight line does not.
  const gainOf = b => (b === 'master' ? (muted ? 0 : MASTER) : level[b] * level[b]);
  function syncGains() {
    if (!AC) return;
    for (const b of ['master', ...BUSES]) bus[b].gain.setTargetAtTime(gainOf(b), AC.currentTime, 0.03);
  }
  function context() {
    if (AC) return AC;
    try {
      AC = new (G.AudioContext || G.webkitAudioContext)();
    } catch (e) {
      return null;
    }
    bus.master = AC.createGain();
    bus.master.connect(AC.destination);
    for (const b of BUSES) {
      bus[b] = AC.createGain();
      bus[b].connect(bus.master);
    }
    for (const b of ['master', ...BUSES]) bus[b].gain.value = gainOf(b);
    const len = AC.sampleRate * 2;
    noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    sea();
    return AC;
  }
  // the sea: low noise that swells and falls about every nine seconds
  function sea() {
    const src = AC.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const lp = AC.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 480;
    const g = AC.createGain();
    g.gain.value = 0.05;
    const lfo = AC.createOscillator(),
      lg = AC.createGain();
    lfo.frequency.value = 0.11;
    lg.gain.value = 0.035;
    lfo.connect(lg);
    lg.connect(g.gain);
    src.connect(lp);
    lp.connect(g);
    g.connect(bus.amb);
    src.start();
    lfo.start();
  }
  function tone(f, at, dur, type, vol, f2) {
    const t0 = AC.currentTime + at,
      o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(bus.fx);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  function hiss(at, dur, freq, vol) {
    const t0 = AC.currentTime + at,
      s = AC.createBufferSource(),
      f = AC.createBiquadFilter(),
      g = AC.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.05, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(bus.fx);
    s.start(t0, Math.random());
    s.stop(t0 + dur + 0.05);
  }

  const CUES = {
    place() {
      tone(150, 0, 0.16, 'sine', 0.5, 90);
      hiss(0, 0.09, 1100, 0.2);
    },
    up() {
      tone(523, 0, 0.2, 'triangle', 0.25);
      tone(659, 0.08, 0.2, 'triangle', 0.25);
      tone(784, 0.16, 0.34, 'triangle', 0.25);
    },
    combo() {
      for (const [i, f] of [392, 494, 587, 784].entries()) tone(f, i * 0.06, 0.5, 'triangle', 0.2);
    },
    research() {
      for (const [i, f] of [392, 523, 659, 784, 1047].entries()) tone(f, i * 0.1, 0.45, 'sine', 0.22);
    },
    decision() {
      tone(660, 0, 0.7, 'sine', 0.3);
      tone(1320, 0, 0.5, 'sine', 0.08);
      tone(495, 0.28, 0.8, 'sine', 0.26);
    },
    good() {
      tone(587, 0, 0.22, 'triangle', 0.18);
      tone(880, 0.09, 0.3, 'triangle', 0.16);
    },
    warn() {
      tone(330, 0, 0.32, 'triangle', 0.2);
    },
    bad() {
      tone(196, 0, 0.55, 'triangle', 0.26);
      tone(185, 0.02, 0.55, 'triangle', 0.2);
    },
    flood() {
      hiss(0, 1.1, 240, 0.55);
      tone(70, 0, 0.9, 'sine', 0.3, 45);
    },
    land() {
      hiss(0, 0.3, 500, 0.4);
      tone(110, 0, 0.22, 'sine', 0.4, 70);
    },
    launch() {
      hiss(0, 4, 260, 0.7);
      tone(60, 0, 4, 'sawtooth', 0.12, 240);
    },
    tick() {
      tone(1200, 0, 0.04, 'sine', 0.06);
    },
  };

  // A loud cue hushes the soft ones (notices) for a moment, and no cue repeats faster than it can be told apart.
  const at = {},
    asked = new Set();
  let hush = 0;
  function play(name, soft) {
    if (!name) return;
    if (!CUES[name]) {
      asked.add(name); // a cue the page asked for that does not exist: check-sound fails on it
      return;
    }
    if (muted) return;
    const now = G.performance ? G.performance.now() : Date.now();
    if (soft && now < hush) return;
    if (!soft) hush = now + 450;
    if (now - (at[name] || 0) < 150) return;
    at[name] = now;
    if (!context()) return;
    if (AC.state === 'suspended') AC.resume();
    try {
      CUES[name]();
    } catch (e) {
      /* sound is a nicety */
    }
  }

  G.Sound = {
    BUSES,
    CUES: Object.keys(CUES),
    play,
    level: b => level[b],
    setLevel(b, v) {
      if (!BUSES.includes(b)) return;
      level[b] = Math.max(0, Math.min(1, +v || 0));
      syncGains();
      save();
    },
    muted: () => muted,
    setMuted(on) {
      muted = !!on;
      syncGains();
      save();
    },
    // cues the page asked for that were not there (for the checks)
    asked: () => [...asked],
    // the bus gains as they are now (for the checks; empty before the first sound)
    gains: () => (AC ? Object.fromEntries(['master', ...BUSES].map(b => [b, bus[b].gain.value])) : {}),
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
