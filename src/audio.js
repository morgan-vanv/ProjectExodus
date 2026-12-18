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
  let muted = false,
    saved0 = {};
  const off = {}; // a bus muted on its own toggle, its slider kept where it was
  try {
    const saved = store && JSON.parse(store.getItem(KEY) || 'null');
    if (saved) saved0 = saved;
    if (saved) {
      if (typeof saved.sea === 'number' && typeof saved.amb !== 'number') saved.amb = saved.sea; // the bus was called the sea
      for (const b of BUSES) if (typeof saved[b] === 'number') level[b] = Math.max(0, Math.min(1, saved[b]));
      muted = !!saved.muted;
      if (saved.off) for (const b of BUSES) off[b] = !!saved.off[b];
    } else muted = !!store && store.getItem(OLD_MUTE) === '1';
  } catch (e) {
    /* a bad save means the defaults */
  }
  function save() {
    if (!store) return;
    try {
      store.setItem(KEY, JSON.stringify(Object.assign({ muted, off, pick: vibe }, level)));
    } catch (e) {
      /* fine */
    }
  }

  let AC = null,
    noiseBuf = null,
    key = { root: 60, mode: 'major' }; // the key the music is in, which the interface plays in too
  const bus = {};
  // A slider is heard on a curve: half way along should sound about half as loud, which a straight line does not.
  const gainOf = b => (b === 'master' ? (muted ? 0 : MASTER) : off[b] ? 0 : level[b] * level[b]);
  const heard = b => !muted && !off[b] && level[b] > 0;
  function syncGains() {
    if (!AC) return;
    for (const b of ['master', ...BUSES]) bus[b].gain.setTargetAtTime(gainOf(b), AC.currentTime, 0.03);
  }
  const noiseOf = ctx => {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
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
    noiseBuf = noiseOf(AC);
    beds = makeBeds(AC, bus.amb, noiseBuf);
    setInterval(worldTick, 250);
    return AC;
  }

  // The instrument every effect is played on: a few synthesized primitives, on any context and into any node, starting
  // at t0. The game plays them live; the checks and the listening clips play them offline.
  function kit(ctx, dest, noise, t0, K = key) {
    // a degree of the music's current scale, so the interface plays in the key the music is in: d from 0, oct up or down
    const note = (d, oct = 0) => {
      const sc = SCALES[K.mode] || SCALES.major,
        o = Math.floor(d / sc.length);
      return 440 * Math.pow(2, (K.root + 12 * (oct + o) + sc[((d % sc.length) + sc.length) % sc.length] - 69) / 12);
    };
    // a struck bar, the interface's own instrument: a round fundamental, the bright fourth harmonic a marimba bar is
    // tuned to, and a little click, the high ones dying first
    function mallet(f, at, vol, dur, pan) {
      const t = t0 + at,
        g = ctx.createGain();
      g.gain.value = vol;
      route(g, { pan });
      for (const [k, a, d] of [
        [1, 1, dur],
        [3.98, 0.3, dur * 0.35],
        [9.7, 0.08, dur * 0.12],
      ]) {
        const o = ctx.createOscillator(),
          e = ctx.createGain();
        o.frequency.value = f * k;
        e.gain.setValueAtTime(0.0001, t);
        e.gain.exponentialRampToValueAtTime(a, t + 0.004);
        e.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, d));
        o.connect(e);
        e.connect(g);
        o.start(t);
        o.stop(t + d + 0.05);
      }
    }
    function tone(f, at, dur, type, vol, f2, o2) {
      const t = t0 + at,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      if (o2 && o2.vib) {
        // a slow wavering, for voices that should sound alive (a whale, a horn)
        const v = ctx.createOscillator(),
          vg = ctx.createGain();
        v.frequency.value = o2.vib;
        vg.gain.value = o2.depth || 20;
        v.connect(vg);
        vg.connect(o.detune);
        v.start(t);
        v.stop(t + dur + 0.05);
      }
      const a = (o2 && o2.attack) || 0.012;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      route(g, o2);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    function hiss(at, dur, freq, vol, o2) {
      const t = t0 + at,
        s = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        g = ctx.createGain();
      s.buffer = noise;
      f.type = (o2 && o2.type) || 'bandpass';
      f.frequency.setValueAtTime(freq, t);
      if (o2 && o2.to) f.frequency.exponentialRampToValueAtTime(o2.to, t + dur);
      f.Q.value = (o2 && o2.q) || 0.8;
      const a = (o2 && o2.attack) || Math.min(0.05, dur / 4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      route(g, o2);
      s.start(t, Math.random());
      s.stop(t + dur + 0.05);
    }
    function route(g, o2) {
      if (o2 && o2.pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = o2.pan;
        g.connect(p);
        p.connect(dest);
      } else g.connect(dest);
    }
    // a burst of tiny clicks: crackling fire, rocks tumbling, coins
    function clicks(at, dur, n, freq, vol) {
      for (let i = 0; i < n; i++)
        hiss(at + Math.random() * dur, 0.012 + Math.random() * 0.03, freq * (0.7 + Math.random() * 0.6), vol, { q: 2 });
    }
    // the low roll of thunder or falling earth: a long dark swell with a crack at its head
    function rumble(at, dur, vol) {
      hiss(at, 0.12, 2400, vol * 0.6, { type: 'highpass', attack: 0.004 });
      hiss(at, dur, 180, vol, { type: 'lowpass', attack: 0.06, to: 60 });
      hiss(at + 0.25, dur * 0.8, 320, vol * 0.5, { type: 'lowpass', to: 90 });
    }
    return { tone, hiss, clicks, rumble, mallet, note };
  }

  // Every effect, as a recipe on the kit: the interface's own, then the world's events and turning points.
  const CUES = {
    // ---- the interface: struck bars in the music's key, so a click is part of the music and not over it ----
    tick(F) {
      F.mallet(F.note(4, 2), 0, 0.05, 0.12);
    },
    place(F) {
      F.tone(140, 0, 0.14, 'sine', 0.35, 80); // the thump of it landing
      F.hiss(0, 0.06, 900, 0.12);
      F.mallet(F.note(0, 0), 0.02, 0.2, 0.6);
    },
    up(F) {
      for (const [i, d] of [0, 2, 4].entries()) F.mallet(F.note(d, 1), i * 0.07, 0.17, 0.7, i * 0.2 - 0.2);
    },
    combo(F) {
      for (const [i, d] of [0, 2, 4, 7].entries()) F.mallet(F.note(d, 1), i * 0.06, 0.16, 0.9, i * 0.15 - 0.2);
      for (const [i, d] of [9, 11].entries()) F.tone(F.note(d, 1), 0.28 + i * 0.07, 1.2, 'sine', 0.04);
    },
    research(F) {
      for (const [i, d] of [0, 2, 4, 6, 7].entries()) F.mallet(F.note(d, 1), i * 0.09, 0.15, 1.1, i * 0.12 - 0.25);
      F.tone(F.note(0, -1), 0, 1.8, 'triangle', 0.06, null, { attack: 0.4 });
    },
    decision(F) {
      F.mallet(F.note(4, 1), 0, 0.22, 1.2);
      F.mallet(F.note(0, 1), 0.26, 0.22, 1.4);
      F.tone(F.note(4, 2), 0, 0.8, 'sine', 0.04);
    },
    good(F) {
      F.mallet(F.note(2, 1), 0, 0.14, 0.5);
      F.mallet(F.note(4, 1), 0.09, 0.14, 0.6);
    },
    warn(F) {
      F.mallet(F.note(1, 0), 0, 0.14, 0.6);
    },
    bad(F) {
      // the root and a semitone over it: a bar that rubs
      F.mallet(F.note(0, 0), 0, 0.15, 0.9);
      F.mallet(F.note(0, 0) * Math.pow(2, 1 / 12), 0.02, 0.11, 0.9);
    },
    raze(F) {
      for (const [i, d] of [4, 2, 0].entries()) F.mallet(F.note(d, 0), i * 0.08, 0.12, 0.5);
      F.clicks(0, 0.4, 8, 1600, 0.07);
      F.hiss(0, 0.35, 400, 0.18, { type: 'lowpass' });
    },
    // the site cannot go there: a dull knock, not a scold
    nope(F) {
      F.tone(150, 0, 0.12, 'triangle', 0.12, 120);
      F.tone(142, 0.01, 0.12, 'triangle', 0.08);
    },
    pause(F) {
      F.tone(F.note(4, 1), 0, 0.28, 'sine', 0.08, F.note(0, 1));
    },
    resume(F) {
      F.tone(F.note(0, 1), 0, 0.22, 'sine', 0.08, F.note(4, 1));
    },
    flood(F) {
      F.hiss(0, 1.1, 240, 0.55);
      F.tone(70, 0, 0.9, 'sine', 0.3, 45);
    },
    land(F) {
      F.hiss(0, 0.25, 500, 0.3);
      F.tone(110, 0, 0.2, 'sine', 0.3, 70);
      F.mallet(F.note(0, -1), 0.03, 0.14, 0.5);
    },
    launch(F) {
      F.hiss(0, 4, 260, 0.7);
      F.tone(60, 0, 4, 'sawtooth', 0.12, 240);
      for (const [i, d] of [0, 4, 7, 9, 11, 14].entries()) F.mallet(F.note(d, 1), 1 + i * 0.3, 0.12, 1.4);
    },

    // ---- the world's events: each its own sound, as it arrives ----
    rains(F) {
      F.hiss(0, 2.4, 5000, 0.12, { type: 'highpass', attack: 0.8 });
      for (const [i, f] of [523, 659, 784, 988].entries()) F.tone(f, 0.15 + i * 0.18, 1.2, 'sine', 0.1, null, { pan: i % 2 ? 0.3 : -0.3 });
    },
    drought(F) {
      F.hiss(0, 2.6, 2600, 0.2, { to: 4200, q: 2, attack: 0.9 });
      F.tone(330, 0.2, 1.6, 'triangle', 0.08, 311);
    },
    redtide(F) {
      F.hiss(0, 2.4, 300, 0.3, { type: 'lowpass', attack: 0.7, to: 140 });
      F.tone(110, 0, 2.2, 'sine', 0.18, 104, { vib: 0.7, depth: 25 });
      F.tone(117, 0.1, 2.2, 'sine', 0.12);
    },
    storm(F) {
      F.rumble(0, 3, 0.6);
      F.hiss(0.2, 2.6, 4200, 0.1, { type: 'highpass', attack: 0.6 });
    },
    cyclone(F) {
      F.hiss(0, 3.2, 500, 0.5, { q: 4, to: 1400, attack: 1 });
      F.hiss(0.4, 2.8, 900, 0.3, { q: 6, to: 420, attack: 0.8, pan: 0.4 });
      F.rumble(0.8, 2.6, 0.4);
    },
    eclipse(F) {
      for (const [i, f] of [1175, 988, 831, 698].entries()) F.tone(f, i * 0.45, 2.4, 'sine', 0.09, f * 0.97, { pan: (i % 2) * 0.6 - 0.3 });
      F.tone(55, 0, 3.5, 'sine', 0.22, 52, { attack: 1.2 });
    },
    calm(F) {
      F.tone(392, 0, 2.6, 'sine', 0.08, null, { attack: 0.6 });
      F.tone(588, 0.4, 2.4, 'sine', 0.05, null, { attack: 0.6 });
    },
    meteor(F) {
      F.tone(2400, 0, 1.4, 'sine', 0.1, 300, { pan: -0.5 });
      F.hiss(0, 1.3, 3000, 0.14, { to: 600, q: 3, pan: -0.3 });
      F.rumble(1.35, 1.6, 0.45);
      for (const [i, f] of [1568, 1976, 2349, 2637].entries()) F.tone(f, 1.6 + i * 0.09, 0.9, 'sine', 0.05, null, { pan: 0.4 });
    },
    herdcome(F) {
      for (let i = 0; i < 9; i++) F.tone(70 + Math.random() * 20, i * 0.16 + Math.random() * 0.05, 0.12, 'sine', 0.22, 45);
      F.tone(587, 1.2, 0.3, 'triangle', 0.12);
      F.tone(784, 1.32, 0.5, 'triangle', 0.12);
    },
    wreck(F) {
      F.tone(98, 0, 1.6, 'sawtooth', 0.05, 82, { vib: 3, depth: 40 }); // timbers groaning
      for (const at of [0.6, 2]) {
        F.tone(587, at, 2.2, 'sine', 0.13); // a bell buoy
        F.tone(1475, at, 1.1, 'sine', 0.04);
      }
    },
    whales(F) {
      F.tone(220, 0, 2.2, 'sine', 0.16, 392, { vib: 4.5, depth: 30, attack: 0.5 });
      F.tone(392, 2.1, 2.4, 'sine', 0.13, 262, { vib: 4, depth: 35, attack: 0.3 });
      F.hiss(0, 4.5, 400, 0.05, { type: 'lowpass', attack: 1 });
    },
    blowout(F) {
      F.hiss(0, 2.5, 900, 0.45, { attack: 0.01, to: 350, q: 1.2 });
      F.tone(140, 0, 0.5, 'square', 0.06, 70);
      F.clicks(0.1, 0.6, 6, 3500, 0.1);
    },
    core(F) {
      for (let i = 0; i < 3; i++) {
        F.tone(880, i * 0.55, 0.22, 'triangle', 0.12);
        F.tone(698, i * 0.55 + 0.25, 0.22, 'triangle', 0.12);
      }
      F.tone(46, 0, 2, 'sine', 0.2);
    },
    blight(F) {
      F.hiss(0, 1.8, 3000, 0.1, { q: 3, to: 1500 });
      for (const [i, f] of [415, 392, 349].entries()) F.tone(f, i * 0.35, 0.9, 'triangle', 0.1);
    },
    castaways(F) {
      F.tone(146, 0, 1.8, 'sawtooth', 0.05, null, { vib: 5, depth: 8, attack: 0.25 }); // a horn across the water
      F.tone(220, 0, 1.8, 'sawtooth', 0.025, null, { attack: 0.25 });
      F.tone(587, 1.7, 0.3, 'triangle', 0.14);
      F.tone(880, 1.8, 0.5, 'triangle', 0.12);
    },
    scholars(F) {
      F.tone(196, 0, 1.4, 'sawtooth', 0.05, null, { vib: 5, depth: 8, attack: 0.2 });
      for (const [i, f] of [659, 784, 988, 1319].entries()) F.tone(f, 1.3 + i * 0.09, 0.7, 'sine', 0.1);
    },
    richvein(F) {
      for (const [i, f] of [2093, 2637, 3136].entries()) F.tone(f, i * 0.22, 0.4, 'sine', 0.08); // picks on stone
      F.clicks(0, 0.7, 5, 4500, 0.08);
      F.tone(523, 0.8, 0.5, 'triangle', 0.12);
      F.tone(784, 0.9, 0.6, 'triangle', 0.12);
    },
    fever(F) {
      F.tone(233, 0, 2.2, 'sine', 0.1, null, { attack: 0.8 });
      F.tone(247, 0, 2.2, 'sine', 0.1, null, { attack: 0.8 });
      F.tone(349, 0.3, 1.9, 'triangle', 0.06, 330, { attack: 0.6 });
    },
    levee(F) {
      F.hiss(0, 0.08, 3000, 0.35, { type: 'highpass', attack: 0.003 }); // the crack
      F.tone(160, 0, 0.18, 'square', 0.06, 80);
      F.hiss(0.15, 1.8, 350, 0.4, { attack: 0.3, to: 220 });
    },
    landslide(F) {
      F.rumble(0, 2.4, 0.55);
      F.clicks(0.2, 1.8, 18, 1800, 0.12);
    },
    traders(F) {
      F.tone(131, 0, 0.9, 'sawtooth', 0.05, null, { attack: 0.15 });
      F.tone(165, 0.95, 1.2, 'sawtooth', 0.05, null, { attack: 0.15 });
      F.clicks(1.6, 0.5, 7, 5200, 0.07); // coin
      F.tone(1568, 1.7, 0.4, 'sine', 0.06);
    },
    wildfire(F) {
      F.hiss(0, 2.4, 260, 0.35, { type: 'lowpass', attack: 0.5 });
      F.clicks(0, 2.4, 22, 2600, 0.1);
    },
    spill(F) {
      for (let i = 0; i < 4; i++) F.tone(180 - i * 22, i * 0.28, 0.35, 'sine', 0.16, 90 - i * 10);
      F.hiss(0, 1.6, 250, 0.2, { type: 'lowpass', attack: 0.2 });
    },

    // ---- the world's turning points ----
    // an early answer (dry spells, high tides): a low gong
    early(F) {
      F.tone(98, 0, 2.6, 'sine', 0.24);
      F.tone(147, 0, 2.2, 'sine', 0.1);
      F.tone(277, 0.02, 1.4, 'sine', 0.05);
    },
    // a threshold passed: a dark chord that swells and will not resolve
    threshold(F) {
      for (const [i, f] of [55, 82, 116.5, 155.6].entries()) F.tone(f, i * 0.12, 4.5, 'sawtooth', 0.06, f * 0.985, { attack: 1.4 });
      F.rumble(0.2, 3.5, 0.35);
    },
    meltdown(F) {
      F.rumble(0, 4, 0.8);
      F.tone(1760, 0.3, 2.5, 'sine', 0.06, 1661, { vib: 7, depth: 50 });
      F.tone(41, 0, 4, 'sine', 0.3);
    },
    // the colony's end: a slow falling cadence, or a rising one when the ship gets away
    lost(F) {
      for (const [i, f] of [392, 349, 311, 262].entries()) F.tone(f, i * 0.6, 2.2, 'triangle', 0.12);
      F.tone(65, 1.8, 3.5, 'sine', 0.2);
    },
    won(F) {
      for (const [i, f] of [392, 494, 587, 784, 988].entries()) F.tone(f, i * 0.22, 2.4, 'triangle', 0.12);
      F.tone(98, 0, 3, 'sine', 0.18);
    },
  };

  // how long each long cue rings, for laying cues end to end in a clip (others are taken as 2.5 seconds or less)
  const CUE_LEN = { whales: 4.6, meteor: 3, launch: 4.6, threshold: 4.8, meltdown: 4, lost: 5.4, won: 3.4, eclipse: 3.8, cyclone: 3.4 };

  // The moments the music steps back for: how far it dips, and for how many seconds, before it comes back.
  const DUCK = {
    threshold: [0.25, 6],
    meltdown: [0.25, 5],
    lost: [0.15, 7],
    won: [0.2, 6],
    launch: [0.3, 5],
    early: [0.6, 3],
  };
  function dipMusic(name) {
    const D = DUCK[name];
    if (!D || !musicFx) return;
    const g = musicFx.dip.gain,
      t = AC.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.setTargetAtTime(D[0], t, 0.12);
    g.setTargetAtTime(1, t + D[1], 1.2);
  }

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
    dipMusic(name);
    try {
      CUES[name](kit(AC, bus.fx, noiseBuf, AC.currentTime));
    } catch (e) {
      /* sound is a nicety */
    }
  }

  // ---------- the world in the sound: the weather in the ambience, and what an event does to the music ----------
  //
  // Each event names its arrival cue (the event's id), and while it lasts (or while its decision waits), the beds it
  // lays under the sea and what it does to the music: muffle closes a filter over it as if heard through rain, duck
  // lowers it, drone holds a low chord in its place, whales sends a call across it now and then.
  const WORLD = {
    rains: { beds: { rain: 0.6 } },
    drought: { beds: { dry: 0.6 }, music: { muffle: 0.15 } },
    redtide: { beds: { sea: 1.3 } },
    storm: { beds: { rain: 1, wind: 0.5 }, music: { muffle: 0.55 } },
    cyclone: { beds: { rain: 1, wind: 1 }, music: { muffle: 0.8, duck: 0.5 } },
    eclipse: { music: { duck: 0.25, drone: 1 } },
    calm: { beds: { sea: 0.3 }, music: { duck: 0.35 } },
    whales: { music: { whales: 1 } },
    wildfire: { beds: { fire: 1 } },
    blowout: { beds: { fire: 0.5 } },
    core: { music: { muffle: 0.3 } },
  };
  // the weather beds: always running, silent until the world asks for one, fading in and out slowly
  let beds = null;
  function makeBeds(ctx, out, noise) {
    const loop = () => {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      s.start(0, Math.random() * 2);
      return s;
    };
    const filt = (type, f, q) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q || 0.7;
      return b;
    };
    const lfo = (rate, depth, param) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = rate;
      g.gain.value = depth;
      o.connect(g);
      g.connect(param);
      o.start();
    };
    const B = {};
    // the sea: low noise that swells and falls about every nine seconds (on until the world turns it down)
    {
      const lp = filt('lowpass', 480),
        g = ctx.createGain(),
        sw = ctx.createGain();
      sw.gain.value = 0.05;
      lfo(0.11, 0.035, sw.gain);
      loop().connect(lp);
      lp.connect(sw);
      sw.connect(g);
      g.connect(out);
      g.gain.value = 1;
      B.sea = g;
    }
    // rain: a bright hiss, and under it a softer one, so it is not only white noise
    {
      const hp = filt('highpass', 900),
        lp = filt('lowpass', 7000),
        g = ctx.createGain(),
        body = filt('bandpass', 1400, 0.4),
        bg = ctx.createGain();
      bg.gain.value = 0.6;
      const n = loop();
      n.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      n.connect(body);
      body.connect(bg);
      bg.connect(g);
      g.gain.value = 0;
      g.connect(out);
      B.rain = g;
      B.rain.top = 0.05;
    }
    // wind: a resonant band that wanders, with gusts
    {
      const bp = filt('bandpass', 600, 3),
        g = ctx.createGain(),
        gust = ctx.createGain();
      gust.gain.value = 0.6;
      lfo(0.07, 350, bp.frequency);
      lfo(0.13, 0.4, gust.gain);
      loop().connect(bp);
      bp.connect(gust);
      gust.connect(g);
      g.gain.value = 0;
      g.connect(out);
      B.wind = g;
      B.wind.top = 0.16;
    }
    // a dry wind: thin and high
    {
      const bp = filt('bandpass', 3200, 2),
        g = ctx.createGain();
      lfo(0.05, 900, bp.frequency);
      loop().connect(bp);
      bp.connect(g);
      g.gain.value = 0;
      g.connect(out);
      B.dry = g;
      B.dry.top = 0.05;
    }
    // fire: a low roar; its crackle is played as clicks by the world's tick
    {
      const lp = filt('lowpass', 260),
        g = ctx.createGain();
      loop().connect(lp);
      lp.connect(g);
      g.gain.value = 0;
      g.connect(out);
      B.fire = g;
      B.fire.top = 0.12;
    }
    // ---- the island up close: beds that the camera brings up as it nears what makes them ----
    const near = (make, top) => {
      const g = ctx.createGain(),
        p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      g.gain.value = 0;
      if (p) {
        g.connect(p);
        p.connect(out);
      } else g.connect(out);
      make(g);
      g.top = top;
      g.pan = p;
      return g;
    };
    // surf: the wash up a beach, slower and nearer than the sea behind it
    B.surf = near(g => {
      const lp = filt('lowpass', 900),
        sw = ctx.createGain();
      sw.gain.value = 0.5;
      lfo(0.16, 0.45, sw.gain);
      loop().connect(lp);
      lp.connect(sw);
      sw.connect(g);
    }, 0.09);
    // a river: water over stones, a bright band whose loudness flickers
    B.river = near(g => {
      const bp = filt('bandpass', 1700, 1.2),
        bp2 = filt('bandpass', 2900, 2),
        fl = ctx.createGain();
      fl.gain.value = 0.6;
      lfo(3.1, 0.25, fl.gain);
      lfo(4.7, 0.2, fl.gain);
      lfo(0.4, 500, bp.frequency);
      const n = loop();
      n.connect(bp);
      n.connect(bp2);
      bp.connect(fl);
      bp2.connect(fl);
      fl.connect(g);
    }, 0.05);
    // leaves: a soft high rustle in the trees, coming and going with the breeze
    B.forest = near(g => {
      const hp = filt('highpass', 3200),
        br = ctx.createGain();
      br.gain.value = 0.5;
      lfo(0.19, 0.45, br.gain);
      loop().connect(hp);
      hp.connect(br);
      br.connect(g);
    }, 0.025);
    // works: the hum of machines, a low chord through a dark filter, beating slowly against itself
    B.works = near(g => {
      const lp = filt('lowpass', 380);
      for (const [f, d] of [
        [55, 0],
        [110, 7],
        [165, -5],
      ]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = d;
        o.connect(lp);
        o.start();
      }
      const hiss = filt('bandpass', 1200, 1);
      const hg = ctx.createGain();
      hg.gain.value = 0.3;
      loop().connect(hiss);
      hiss.connect(hg);
      hg.connect(g);
      lp.connect(g);
    }, 0.03);
    // a town: many people talking at once, too far off for words
    B.town = near(g => {
      const bp = filt('bandpass', 650, 1.6),
        bp2 = filt('bandpass', 1300, 2.5),
        fl = ctx.createGain();
      fl.gain.value = 0.6;
      lfo(5.3, 0.25, fl.gain);
      lfo(0.31, 0.2, fl.gain);
      const n = loop();
      n.connect(bp);
      n.connect(bp2);
      bp.connect(fl);
      bp2.connect(fl);
      fl.connect(g);
    }, 0.05);
    B.sea.top = 1;
    B.out = out;
    B.noise = noise;
    return B;
  }
  // what the world is doing now, as the page last said
  let weather = null,
    waiting = null,
    lastWhale = 0,
    musicFx = null;
  function worldNow() {
    const fx = { beds: { sea: 1, rain: 0, wind: 0, dry: 0, fire: 0 }, music: { muffle: 0, duck: 0, drone: 0, whales: 0 } };
    for (const id of [weather, waiting]) {
      const W = id && WORLD[id];
      if (!W) continue;
      if (W.beds) for (const k in W.beds) fx.beds[k] = k === 'sea' ? W.beds[k] : Math.max(fx.beds[k], W.beds[k]);
      if (W.music) for (const k in W.music) fx.music[k] = Math.max(fx.music[k], W.music[k]);
    }
    return fx;
  }
  // four times a second: move every bed and the music toward what the world is doing, and play what is played as notes
  function worldTick() {
    if (!AC || !beds) return;
    const fx = worldNow(),
      t = AC.currentTime;
    for (const k in fx.beds) beds[k].gain.setTargetAtTime(fx.beds[k] * beds[k].top, t, 2.5);
    if (fx.beds.fire > 0 && !muted) kit(AC, bus.amb, noiseBuf, t).clicks(0, 0.25, Math.round(3 * fx.beds.fire), 2600, 0.08);
    if (heard('amb')) islandTick(AC, beds, bus.amb, noiseBuf, t, nearNow, uneaseOf(warm), fx.beds.rain, 0.25);
    if (musicFx) {
      const m = fx.music;
      musicFx.lp.frequency.setTargetAtTime(18000 * Math.pow(0.01, m.muffle), t, 1.5);
      musicFx.duck.gain.setTargetAtTime(1 - m.duck, t, 2);
      musicFx.drone.gain.setTargetAtTime(m.drone * 0.05, t, 3);
      if (m.whales && t - lastWhale > 14 && heard('music')) {
        lastWhale = t;
        CUES.whales(kit(AC, musicFx.out, noiseBuf, t + Math.random() * 3));
      }
    }
  }

  // ---------- the living island: what is near the camera, heard ----------
  //
  // The page says, a couple of times a second, how much of each kind of thing is near the middle of the view and on which
  // side (Sound.setNear). Some kinds are beds that rise and fall (surf, a river, leaves, machines, a town); some are
  // sounds that happen now and then, more often the more there is (birds, frogs, crickets, a herd's bell, a mill, a clank
  // in the works, a wave breaking). Birds and crickets go quiet as the world warms and in the rain.
  //
  // SOURCES is what makes each sound: by site, by ground, and a few that the page works out (a shore, a river, a herd).
  // full is how much of a kind it takes to be heard at full strength.
  const SOURCES = {
    sites: {
      wheel: 'mill',
      tidal: 'mill',
      mill: 'mill',
      sawmill: 'mill',
      smelter: 'works',
      arc: 'works',
      factory: 'works',
      kiln: 'works',
      burner: 'works',
      refinery: 'works',
      still: 'works',
      drill: 'works',
      pump: 'works',
      bore: 'works',
      oilplant: 'works',
      reactor: 'works',
      turbine: 'works',
      crane: 'works',
      pit: 'works',
      quarry: 'works',
      mine: 'works',
      umine: 'works',
      habitat: 'town',
      pub: 'town',
      station: 'town',
      lab: 'town',
      farm: 'field',
      pasture: 'field',
      greenhouse: 'field',
    },
    ground: { forest: 'forest', marsh: 'marsh', meadow: 'field' },
    worked: ['surf', 'river', 'herd'],
  };
  const NEAR = {
    surf: { full: 6 },
    forest: { full: 6 },
    river: { full: 3 },
    marsh: { full: 2 },
    field: { full: 5 },
    herd: { full: 1 },
    mill: { full: 1.5 },
    works: { full: 2 },
    town: { full: 3 },
  };
  // the sounds that happen now and then: how many a second at full strength, and the recipe
  const NOW_AND_THEN = {
    forest: {
      rate: 0.9,
      play(F, pan) {
        // a bird: a few quick notes, each its own little glide
        const f = 2400 + Math.random() * 2200,
          n = 2 + Math.floor(Math.random() * 4),
          up = Math.random() < 0.5;
        for (let i = 0; i < n; i++)
          F.tone(f * (1 + (Math.random() - 0.5) * 0.15), i * 0.11, 0.08 + Math.random() * 0.05, 'sine', 0.09, f * (up ? 1.25 : 0.8), {
            pan,
          });
      },
    },
    marsh: {
      rate: 0.5,
      play(F, pan) {
        const f = 180 + Math.random() * 120;
        for (const at of [0, 0.09]) F.tone(f, at, 0.07, 'square', 0.025, f * 0.85, { pan });
      },
    },
    field: {
      rate: 0.7,
      play(F, pan) {
        // a cricket: three fast pulses of one high note
        const f = 4300 + Math.random() * 600;
        for (let i = 0; i < 3; i++) F.tone(f, i * 0.045, 0.03, 'sine', 0.04, null, { pan });
      },
    },
    herd: {
      rate: 0.25,
      play(F, pan) {
        // a bell round a neck: two inharmonic partials, struck softly
        F.tone(560, 0, 0.5, 'square', 0.02, null, { pan });
        F.tone(845, 0, 0.35, 'square', 0.015, null, { pan });
      },
    },
    mill: {
      rate: 0.7,
      play(F, pan) {
        // a wheel turning: a wooden knock and a creak
        F.tone(900, 0, 0.05, 'sine', 0.07, 700, { pan });
        if (Math.random() < 0.5) F.tone(130, 0.08, 0.45, 'sawtooth', 0.012, 118, { pan, vib: 6, depth: 30 });
      },
    },
    works: {
      rate: 0.3,
      play(F, pan) {
        // metal on metal: three partials that do not agree
        for (const [f, v] of [
          [320, 0.04],
          [811, 0.03],
          [1453, 0.02],
        ])
          F.tone(f * (0.9 + Math.random() * 0.2), 0, 0.4, 'sine', v, null, { pan });
      },
    },
    surf: {
      rate: 0.12,
      play(F, pan) {
        F.hiss(0, 2.6, 600, 0.12, { type: 'lowpass', attack: 1, to: 1800, pan });
      },
    },
  };
  let nearNow = {},
    nearAt = {};
  // a quarter second of the island: the beds move toward what is near, and the now-and-then sounds roll their dice
  function islandTick(ctx, B, dest, noise, t, nearBy, u, rain, dt) {
    for (const k of ['surf', 'river', 'forest', 'works', 'town']) {
      const [v, pan] = nearBy[k] || [0, 0];
      B[k].gain.setTargetAtTime(v * B[k].top, t, 1.2);
      if (B[k].pan) B[k].pan.pan.setTargetAtTime(pan, t, 1.2);
    }
    for (const k in NOW_AND_THEN) {
      const [v, pan] = nearBy[k] || [0, 0];
      // the living things fall quiet as the world warms, and under the rain
      const alive = k === 'forest' || k === 'field' || k === 'marsh' ? (1 - 0.85 * u) * (1 - 0.8 * rain) : 1;
      if (v > 0 && Math.random() < NOW_AND_THEN[k].rate * v * alive * dt)
        NOW_AND_THEN[k].play(kit(ctx, dest, noise, t + Math.random() * dt), Math.max(-1, Math.min(1, pan + (Math.random() - 0.5) * 0.4)));
    }
  }

  // ---------- music: generative ambient that follows the world ----------
  //
  // Nothing is a recording. A piece is made when it starts: a key, a mode, a run of chords, a short motif that the lead
  // plays over each chord, shifted to it and now and then changed, and often an arpeggio running under it. After a few
  // rounds the piece settles on its home chord, rests a little, and a new one begins. The sea carries on under the rests.
  //
  // The world chooses the vibe: Garden while the island is well, Drift as the weather turns and the tipping point nears,
  // Storm past No return (STAGES). Within a vibe, unease (the warming, from none to Collapse) darkens it: the mode slides
  // from bright to dark, the tape wobbles further, the pads close in and wrong notes creep into the line.
  //
  // A vibe is data: which voices play, how fast, how dense, how much it darkens. The port can keep these tables and
  // rebuild the voices.
  const SCALES = {
    lydian: [0, 2, 4, 6, 7, 9, 11],
    major: [0, 2, 4, 5, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    aeolian: [0, 2, 3, 5, 7, 8, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
  };
  const DARK = Object.keys(SCALES); // brightest first
  // which vibe the world plays at each warming; unease is the warming against Collapse
  const STAGES = [
      { at: 0, vibe: 'garden' },
      { at: 20, vibe: 'drift' },
      { at: 60, vibe: 'storm' },
    ],
    UNEASE_FULL = 80;
  const stageOf = w => STAGES.reduce((v, s) => (w >= s.at ? s.vibe : v), STAGES[0].vibe),
    uneaseOf = w => Math.max(0, Math.min(1, w / UNEASE_FULL));
  const VIBES = {
    // Mort Garson's Plantasia: a warm analogue lead that bounces on eighth notes, a round bass, a pad, a plucked arpeggio
    garden: {
      name: 'Garden',
      bpm: [78, 92],
      keys: [55, 57, 60, 62],
      modes: ['major', 'lydian', 'mixolydian'],
      progs: [
        [0, 3, 4, 0],
        [0, 5, 3, 4],
        [0, 3, 1, 4],
        [0, 2, 3, 4],
      ],
      chordBeats: 4,
      step: 0.5,
      lead: 'moog',
      pad: 'warm',
      bass: 'bounce',
      density: 0.5,
      answer: 0.6,
      wow: 4,
      gain: 1,
      darken: 2,
      rounds: [3, 5],
      rest: [3, 7],
      arp: { chance: 0.6, every: 0.25, voice: 'pluck', span: 6, pattern: 'updown', vel: 0.5 },
    },
    // C418: a soft piano played like a person plays it. Its line is a phrase over two chords, a question and then an answer
    // that comes home; the left hand rolls through each chord; the pedal is down, so notes run into each other; a third
    // under the tune now and then; never quite on the beat; louder in the middle of a phrase than at its ends.
    piano: {
      name: 'Piano',
      bpm: [60, 72],
      keys: [55, 57, 60, 62, 64],
      modes: ['major', 'lydian', 'dorian'],
      progs: [
        [0, 5, 3, 4],
        [0, 3, 0, 4],
        [5, 3, 0, 4],
        [0, 2, 5, 3],
        [0, 4, 5, 3, 0, 4, 3, 4],
        [5, 2, 3, 0, 5, 2, 3, 4],
      ],
      chordBeats: 8,
      step: 1,
      lead: 'piano',
      pad: 'soft',
      bass: 'flow',
      density: 0.5,
      answer: 1,
      phrase: true,
      sustain: 1.5,
      wet: 0.8,
      dyads: 0.3,
      rubato: 0.03,
      wow: 2,
      gain: 1.1,
      darken: 2,
      rounds: [2, 3],
      rest: [5, 10],
      arp: { chance: 0.15, every: 0.5, voice: 'piano', span: 4, pattern: 'up', vel: 0.2 },
    },
    // the ambient side of Aphex Twin: wide detuned pads that drift out of tune, struck bells, a slow glassy arpeggio
    drift: {
      name: 'Drift',
      bpm: [48, 58],
      keys: [50, 52, 55, 57],
      modes: ['dorian', 'lydian', 'mixolydian'],
      progs: [
        [0, 6, 5, 6],
        [0, 3, 0, 4],
        [0, 5, 0, 3],
      ],
      chordBeats: 8,
      step: 1,
      lead: 'bell',
      pad: 'wide',
      bass: 'sub',
      density: 0.22,
      answer: 0.35,
      wow: 16,
      gain: 1.6,
      darken: 2,
      rounds: [2, 3],
      rest: [4, 8],
      arp: { chance: 0.5, every: 0.5, voice: 'glass', span: 5, pattern: 'up', vel: 0.45 },
    },
    // the world past saving: a driving acid arpeggio, a pulsing bass, broken drums, bells over a dark pad
    storm: {
      name: 'Storm',
      bpm: [106, 116],
      keys: [45, 47, 50, 52],
      modes: ['aeolian', 'dorian'],
      progs: [
        [0, 5, 3, 4],
        [0, 3, 5, 4],
        [0, 6, 5, 4],
        [0, 0, 5, 6],
      ],
      chordBeats: 4,
      step: 0.5,
      lead: 'bell',
      pad: 'dark',
      bass: 'pulse',
      density: 0.25,
      answer: 0.4,
      wow: 8,
      gain: 0.85,
      darken: 1,
      rounds: [4, 6],
      rest: [2, 4],
      arp: { chance: 1, every: 0.25, voice: 'acid', span: 8, pattern: 'updown', vel: 0.8 },
      drums: true,
    },
  };
  // 'world' is not a vibe of its own: it lets the warming choose
  const VIBE_ORDER = ['world', ...Object.keys(VIBES)],
    VIBE_NAMES = Object.assign({ world: 'The world' }, ...Object.keys(VIBES).map(k => ({ [k]: VIBES[k].name })));
  const pick = a => a[Math.floor(Math.random() * a.length)],
    between = ([a, b]) => a + Math.random() * (b - a),
    hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // A player plays on any context and into any node: the live game's, or an offline one that renders a clip to listen to.
  // choose(t) says what to play from time t: { pick: a vibe or 'world', warm }.
  function musicPlayer(ctx, out, choose, onPiece) {
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // the room: a reverb from decaying noise, a soft compressor so no chord can clip, and a delay for the lead
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 3;
    // each vibe's own loudness, so the world's stages hand over without a dip or a jump
    const vibeGain = ctx.createGain();
    let lastGain = 1,
      pedal = 1; // how long a piano note rings: longer with the pedal down
    vibeGain.connect(comp);
    comp.connect(out);
    const dry = ctx.createGain(),
      wet = ctx.createGain(),
      verb = ctx.createConvolver();
    dry.gain.value = 0.75;
    wet.gain.value = 0.55;
    const len = Math.floor(ctx.sampleRate * 3),
      ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb.buffer = ir;
    const mix = ctx.createGain();
    mix.connect(dry);
    mix.connect(verb);
    verb.connect(wet);
    dry.connect(vibeGain);
    wet.connect(vibeGain);
    // drums stay out of the reverb: they would wash the room out
    const kit = ctx.createGain();
    kit.gain.value = 0.9;
    kit.connect(vibeGain);
    const echo = ctx.createDelay(2),
      fb = ctx.createGain(),
      tone = ctx.createBiquadFilter(),
      send = ctx.createGain();
    tone.type = 'lowpass';
    tone.frequency.value = 1800;
    fb.gain.value = 0.32;
    send.gain.value = 0.3;
    send.connect(echo);
    echo.connect(tone);
    tone.connect(fb);
    fb.connect(echo);
    tone.connect(mix);
    // tape wobble: one slow wavering pitch that every voice follows, deeper the more the vibe drifts and the world frays
    const wow = ctx.createOscillator(),
      wowDepth = ctx.createGain(),
      flutter = ctx.createOscillator(),
      flutterDepth = ctx.createGain();
    wow.frequency.value = 0.21;
    flutter.frequency.value = 0.067;
    wow.connect(wowDepth);
    flutter.connect(flutterDepth);
    wow.start();
    flutter.start();
    const wobble = o => {
      wowDepth.connect(o.detune);
      flutterDepth.connect(o.detune);
    };
    function setWow(cents, t) {
      wowDepth.gain.setTargetAtTime(cents, t, 1);
      flutterDepth.gain.setTargetAtTime(cents * 0.7, t, 1);
    }
    const panned = (node, p) => {
      if (!ctx.createStereoPanner) return node.connect(mix);
      const s = ctx.createStereoPanner();
      s.pan.value = p;
      node.connect(s);
      s.connect(mix);
    };
    function osc(type, f, t, end) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      wobble(o);
      o.start(t);
      o.stop(end);
      return o;
    }
    function env(t, a, peak, hold, r) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.setValueAtTime(peak, t + a + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + r);
      return g;
    }
    function burst(t, dur, type, freq, vol, dest) {
      const s = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        g = env(t, 0.001, vol, 0, dur);
      s.buffer = noise;
      f.type = type;
      f.frequency.value = freq;
      s.connect(f);
      f.connect(g);
      g.connect(dest);
      s.start(t, Math.random() * 0.5);
      s.stop(t + dur + 0.05);
      return g;
    }

    const VOICE = {
      // a struck string: a few partials, the high ones dying first, and the felt of the hammer
      piano(m, t, vel, _dur, pan) {
        const f = hz(m),
          d = Math.max(1.4, Math.min(5.5, 3.4 * Math.pow(262 / f, 0.4))) * pedal,
          lp = ctx.createBiquadFilter(),
          g = ctx.createGain();
        lp.type = 'lowpass';
        lp.frequency.value = 900 + 2600 * vel;
        g.gain.value = vel * 0.5;
        lp.connect(g);
        panned(g, pan);
        for (const [k, a] of [
          [1, 0.55],
          [2, 0.24],
          [3, 0.1],
          [4, 0.05],
          [5, 0.025],
        ]) {
          const o = osc('sine', f * k * (1 + 0.0004 * k * k), t, t + d + 0.1),
            e = ctx.createGain();
          e.gain.setValueAtTime(0, t);
          e.gain.linearRampToValueAtTime(a, t + 0.005);
          e.gain.exponentialRampToValueAtTime(0.0001, t + d / Math.sqrt(k));
          o.connect(e);
          e.connect(lp);
        }
        burst(t, 0.03, 'bandpass', 2200, 0.05 * vel, lp);
        return g;
      },
      // the Moog: saw and square through a resonant filter that snaps shut, with a little vibrato once the note holds
      moog(m, t, vel, dur, pan) {
        const f = hz(m),
          end = t + dur + 0.2,
          lp = ctx.createBiquadFilter(),
          g = env(t, 0.01, vel * 0.11, Math.max(0, dur - 0.05), 0.18);
        lp.type = 'lowpass';
        lp.Q.value = 7;
        lp.frequency.setValueAtTime(f * 7, t);
        lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.22);
        const a = osc('sawtooth', f, t, end),
          b = osc('square', f * 1.003, t, end);
        const vib = ctx.createOscillator(),
          vd = ctx.createGain();
        vib.frequency.value = 5.2;
        vd.gain.setValueAtTime(0, t);
        vd.gain.linearRampToValueAtTime(9, t + 0.35);
        vib.connect(vd);
        vd.connect(a.detune);
        vd.connect(b.detune);
        vib.start(t);
        vib.stop(end);
        const bg = ctx.createGain();
        bg.gain.value = 0.5;
        a.connect(lp);
        b.connect(bg);
        bg.connect(lp);
        lp.connect(g);
        panned(g, pan);
        return g;
      },
      // a bell: one sine bending another at an unrelated ratio, the bend dying fast so it rings clean
      bell(m, t, vel, _dur, pan) {
        const f = hz(m),
          d = 4.5,
          car = osc('sine', f, t, t + d),
          mod = osc('sine', f * 3.51, t, t + d),
          md = ctx.createGain(),
          g = env(t, 0.004, vel * 0.13, 0, d);
        md.gain.setValueAtTime(f * 2.2, t);
        md.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.4);
        mod.connect(md);
        md.connect(car.frequency);
        car.connect(g);
        panned(g, pan);
        return g;
      },
      // the arpeggio voices: short and quiet, so they run under the lead rather than over it
      pluck(m, t, vel, _dur, pan) {
        const f = hz(m),
          lp = ctx.createBiquadFilter(),
          g = env(t, 0.004, vel * 0.05, 0, 0.22);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(f * 6, t);
        lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.15);
        osc('square', f, t, t + 0.3).connect(lp);
        lp.connect(g);
        panned(g, pan);
        return g;
      },
      glass(m, t, vel, _dur, pan) {
        const f = hz(m),
          g = env(t, 0.02, vel * 0.05, 0, 1.4);
        osc('sine', f, t, t + 1.5).connect(g);
        const o = osc('sine', f * 2.002, t, t + 1.5),
          h = ctx.createGain();
        h.gain.value = 0.35;
        o.connect(h);
        h.connect(g);
        panned(g, pan);
        return g;
      },
      // the acid line: a saw through a screaming filter whose opening sweeps slowly up and down over the piece
      acid(m, t, vel, _dur, pan) {
        const f = hz(m),
          lp = ctx.createBiquadFilter(),
          g = env(t, 0.003, vel * 0.075, 0.04, 0.12),
          open = 2 + 5 * (0.5 + 0.5 * Math.sin(t * 0.21));
        lp.type = 'lowpass';
        lp.Q.value = 11;
        lp.frequency.setValueAtTime(Math.min(16000, f * open * 2), t);
        lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.13);
        osc('sawtooth', f, t, t + 0.25).connect(lp);
        lp.connect(g);
        panned(g, pan);
        return g;
      },
    };
    // pads: a chord held under the bar, two detuned voices a note, through a dark filter that closes as the world frays
    const PAD = {
      warm: { type: 'triangle', cut: 1400, a: 0.6, r: 1.6, vol: 0.05, spread: 6 },
      soft: { type: 'sawtooth', cut: 650, a: 2.2, r: 3, vol: 0.022, spread: 7 },
      wide: { type: 'sawtooth', cut: 900, a: 3.5, r: 5, vol: 0.03, spread: 14 },
      dark: { type: 'sawtooth', cut: 520, a: 0.9, r: 2.2, vol: 0.032, spread: 11 },
    };
    function pad(kind, notes, t, dur, u) {
      const P = PAD[kind],
        lp = ctx.createBiquadFilter(),
        g = env(t, P.a, P.vol, Math.max(0, dur - P.a), P.r),
        end = t + dur + P.r + 0.1;
      lp.type = 'lowpass';
      lp.frequency.value = P.cut * (1 - 0.4 * u);
      lp.connect(g);
      g.connect(mix);
      notes.forEach((m, i) => {
        for (const s of [-1, 1]) {
          const o = osc(P.type, hz(m), t, end);
          o.detune.value = s * P.spread * (1 + u);
          const pg = ctx.createGain();
          pg.gain.value = 1 / notes.length;
          o.connect(pg);
          if (ctx.createStereoPanner) {
            const sp = ctx.createStereoPanner();
            sp.pan.value = s * 0.35 * ((i % 2) * 2 - 1);
            pg.connect(sp);
            sp.connect(lp);
          } else pg.connect(lp);
        }
      });
    }
    const BASS = {
      // a round low note on the first and third beat, jumping the octave now and then
      bounce(root, t, beat) {
        for (const at of [0, 2]) {
          const m = root - 12 + (at && Math.random() < 0.3 ? 12 : 0),
            s = t + at * beat,
            lp = ctx.createBiquadFilter(),
            g = env(s, 0.01, 0.16, beat * 0.5, 0.35);
          lp.type = 'lowpass';
          lp.frequency.value = 420;
          osc('triangle', hz(m), s, s + beat + 0.5).connect(lp);
          lp.connect(g);
          g.connect(mix);
        }
      },
      // the left hand rolling through the chord: the root low, the fifth, the octave, the tenth, and back
      flow(root, t, beat, beats, P, c) {
        const pat = [
          [0, deg(P, c) - 12, 0.42],
          [1, deg(P, c + 4) - 12, 0.3],
          [2, deg(P, c), 0.32],
          [3, deg(P, c + 2), 0.26],
          [4.5, deg(P, c), 0.28],
          [5.5, deg(P, c + 4) - 12, 0.26],
          [6.5, deg(P, c) - 12, 0.3],
        ];
        for (const [at, m, v] of pat) {
          if (at >= beats) break;
          if (at > 0 && Math.random() < 0.15) continue; // a gap, so it is not a machine
          VOICE.piano(m, t + at * beat + (Math.random() - 0.5) * 0.04, v, 0, -0.25);
        }
      },
      // a sub that swells under the whole chord
      sub(root, t, beat, beats) {
        const d = beat * beats,
          g = env(t, d * 0.4, 0.06, d * 0.3, d * 0.5);
        osc('sine', hz(root - 12), t, t + d * 1.3).connect(g);
        g.connect(mix);
      },
      // eighth notes on the root, leaning on the first of each beat
      pulse(root, t, beat, beats) {
        for (let k = 0; k < beats * 2; k++) {
          const s = t + k * beat * 0.5,
            lp = ctx.createBiquadFilter(),
            g = env(s, 0.005, k % 2 ? 0.07 : 0.12, beat * 0.2, 0.12);
          lp.type = 'lowpass';
          lp.frequency.value = 300;
          osc('sawtooth', hz(root - 12), s, s + beat * 0.5 + 0.15).connect(lp);
          lp.connect(g);
          g.connect(kit);
        }
      },
    };
    const DRUM = {
      kick(t, v) {
        const o = ctx.createOscillator(),
          g = env(t, 0.002, 0.5 * v, 0, 0.32);
        o.frequency.setValueAtTime(140, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        o.connect(g);
        g.connect(kit);
        o.start(t);
        o.stop(t + 0.4);
      },
      hat(t, v) {
        burst(t, 0.045, 'highpass', 7000, 0.09 * v, kit);
      },
      snare(t, v) {
        burst(t, 0.16, 'bandpass', 1800, 0.22 * v, kit);
        const g = env(t, 0.002, 0.12 * v, 0, 0.1),
          o = ctx.createOscillator();
        o.frequency.value = 190;
        o.connect(g);
        g.connect(kit);
        o.start(t);
        o.stop(t + 0.15);
      },
    };

    // ---- the piece ----
    let piece = null,
      steps = 0,
      next = ctx.currentTime + 0.2;
    const deg = (P, d) => {
      const sc = SCALES[P.mode],
        o = Math.floor(d / sc.length);
      return P.root + 12 * o + sc[((d % sc.length) + sc.length) % sc.length];
    };
    // the vibe to play now: a pinned one, or the world's
    const wanted = c => (c.pick === 'world' ? stageOf(c.warm) : c.pick);
    function compose(t) {
      const c = choose(t),
        key = wanted(c),
        V = VIBES[key],
        u = uneaseOf(c.warm),
        steps = Math.round(V.chordBeats / V.step),
        motif = makeMotif(V, steps);
      // unease slides the mode toward the dark end of the scale list
      const mode = DARK[Math.min(DARK.length - 1, DARK.indexOf(pick(V.modes)) + Math.round(u * V.darken))];
      setWow(V.wow + 22 * u, t);
      // down at once, so a loud vibe never starts at a quiet one's level; up slowly, under the first chord
      vibeGain.gain.setTargetAtTime(V.gain, Math.max(0, t - 0.3), V.gain < lastGain ? 0.08 : 0.8);
      lastGain = V.gain;
      pedal = V.sustain || 1;
      wet.gain.setTargetAtTime(V.wet || 0.55, t, 1);
      return {
        V,
        key,
        pinned: c.pick !== 'world',
        u,
        root: pick(V.keys),
        mode,
        prog: pick(V.progs),
        beat: 60 / between(V.bpm),
        steps,
        motif,
        arp: V.arp && Math.random() < V.arp.chance ? 0 : -1,
        rounds: Math.round(between(V.rounds)),
        round: 0,
        chord: 0,
        step: 0,
      };
    }
    // The lead's motif: a walk over the chord's notes, strong beats on them. A phrased vibe gets one over two chords: the
    // question, then the answer, which keeps the question's rhythm, changes its notes, and ends at home.
    function makeMotif(V, steps) {
      const walk = (n, from) => {
        const out = [];
        let at = from;
        for (let s = 0; s < n; s++) {
          const strong = s % Math.round(1 / V.step) === 0;
          if (s === 0 || Math.random() < V.density * (strong ? 1.3 : 0.8)) {
            at = Math.max(-1, Math.min(7, at + pick(strong ? [-2, 0, 2] : [-1, 1, -2, 2, 0])));
            out.push(strong ? at - (at % 2) : at); // strong beats lean on the chord's own notes
          } else out.push(null);
        }
        return out;
      };
      const q = walk(steps, 2);
      if (!V.phrase) return q;
      // the question ends away from home
      const lastQ = q.map((m, i) => (m === null ? -1 : i)).reduce((a, b) => Math.max(a, b));
      q[lastQ] = pick([1, 3, 4]);
      const a = q.map(m => (m === null ? null : Math.max(-1, Math.min(7, m + pick([-2, -1, 0, 0, 1, 2])))));
      const lastA = a.map((m, i) => (m === null ? -1 : i)).reduce((x, y) => Math.max(x, y));
      a[lastA] = 0;
      return q.concat(a);
    }
    // a round is played again with a few of its notes changed, so a phrase comes back but never quite the same
    const vary = P => {
      P.motif = P.motif.map((m, i) =>
        m === null || i === P.motif.length - 1 || Math.random() > 0.25 ? m : Math.max(-1, Math.min(7, m + pick([-2, -1, 1, 2]))),
      );
    };
    // a wrong note: a semitone off, more often the worse the world
    const sour = (P, m, k) => (Math.random() < P.u * k ? m + pick([-1, 1]) : m);
    // one step of the piece: a chord starts on its first step, the lead plays the motif shifted to the chord, the arpeggio
    // runs through the chord's notes, and the drums keep time
    function play(P, t) {
      const V = P.V,
        c = P.prog[P.chord],
        len = P.beat * V.chordBeats;
      if (P.step === 0) {
        const notes = [deg(P, c), deg(P, c + 2), deg(P, c + 4), deg(P, c + (Math.random() < 0.4 ? 6 : 7))];
        if (Math.random() < P.u * 0.35) notes.push(deg(P, c) + 1); // a cluster that rubs
        pad(V.pad, notes, t, len, P.u);
        BASS[V.bass](deg(P, c), t, P.beat, V.chordBeats, P, c);
      }
      // the second chord of each pair answers the first: fewer notes, so the line breathes. A phrased vibe's motif already
      // spans both chords, its second half the answer.
      const at = V.phrase ? (P.chord % 2) * P.steps + P.step : P.step,
        m = P.motif[at],
        quiet = P.chord % 2 === 1 && Math.random() > V.answer;
      if (m !== null && !quiet) {
        const d = c + m + (Math.random() < 0.12 ? pick([-1, 1]) : 0),
          // a phrase swells to its middle and falls away at its ends
          swell = V.phrase ? 0.75 + 0.35 * Math.sin((Math.PI * at) / P.motif.length) : 1,
          vel = (0.55 + Math.random() * 0.35) * swell,
          s = t + (V.rubato ? (Math.random() - 0.5) * 2 * V.rubato : 0);
        VOICE[V.lead](sour(P, deg(P, d) + 12, 0.12), s, vel, P.beat * V.step * 0.9, Math.random() * 0.6 - 0.3).connect(send);
        // a third under the tune on the strong beats, now and then
        if (V.dyads && P.step % 2 === 0 && Math.random() < V.dyads) VOICE[V.lead](deg(P, d - 2) + 12, s + 0.015, vel * 0.55, 0, 0);
      }
      if (P.arp >= 0) {
        const A = V.arp,
          tones = [];
        for (let k = 0; tones.length < A.span; k++) tones.push(c + [0, 2, 4][k % 3] + 7 * Math.floor(k / 3));
        for (let k = 0; k * A.every < V.step - 1e-6; k++, P.arp++) {
          const n = tones.length,
            i = A.pattern === 'updown' ? (P.arp % (2 * n - 2) < n ? P.arp % (2 * n - 2) : 2 * n - 2 - (P.arp % (2 * n - 2))) : P.arp % n;
          VOICE[A.voice](
            sour(P, deg(P, tones[i]), 0.08),
            t + k * A.every * P.beat,
            A.vel * (k % 2 ? 0.8 : 1),
            A.every * P.beat,
            (i / n - 0.5) * 0.8,
          );
        }
      }
      if (V.drums) {
        for (let k = 0; k * 0.25 < V.step - 1e-6; k++) {
          const pos = (P.step * V.step + k * 0.25) % V.chordBeats,
            s = t + k * 0.25 * P.beat;
          if (pos === 0 || pos === 2.5 || (pos === 1.75 && Math.random() < 0.3)) DRUM.kick(s, 1);
          if (pos % 1 === 0.5) DRUM.hat(s, 0.8 + Math.random() * 0.2);
          else if (pos % 0.5 === 0.25 && Math.random() < 0.35) DRUM.hat(s, 0.4);
          if ((pos === 1 || pos === 3) && Math.random() < 0.3 + P.u) DRUM.snare(s, 0.9);
        }
      }
    }
    // the piece ends on its home chord, held, and a rest before the next
    function close(P, t) {
      const len = P.beat * P.V.chordBeats * 1.5;
      pad(P.V.pad, [deg(P, 0), deg(P, 2), deg(P, 4), deg(P, 7)], t, len, P.u);
      BASS[P.V.bass](deg(P, 0), t, P.beat, P.V.chordBeats, P, 0);
      VOICE[P.V.lead](deg(P, 7) + 12, t + P.beat, 0.5, P.beat * 2, 0).connect(send);
      return t + len + between(P.V.rest);
    }
    // schedule everything that starts before `until`
    function schedule(until) {
      while (next < until) {
        if (!piece) {
          piece = compose(next);
          if (onPiece) onPiece(piece);
        }
        const P = piece,
          now = wanted(choose(next));
        if (now !== P.key) {
          // a pinned vibe changed by hand: let what rings ring, and start afresh
          if (P.pinned) {
            piece = null;
            next += 1.5;
            continue;
          }
          // the world moved on: finish this round, and the next piece will be the world's
          P.rounds = Math.min(P.rounds, P.round + 1);
        }
        play(P, next);
        steps++;
        next += P.beat * P.V.step;
        if (++P.step >= P.steps) {
          P.step = 0;
          if (++P.chord >= P.prog.length) {
            P.chord = 0;
            if (P.V.phrase) vary(P);
            if (++P.round >= P.rounds) {
              next = close(P, next);
              piece = null;
            }
          }
        }
      }
    }
    return {
      schedule,
      steps: () => steps,
      // skip ahead without playing (while the music is silent), so it does not rush to catch up
      skip(t) {
        if (next < t) next = t;
      },
    };
  }

  // the live game's music: scheduled a little ahead, four times a second, and not at all while it cannot be heard
  let vibe = saved0.pick in VIBE_NAMES ? saved0.pick : 'world',
    warm = 0,
    music = null;
  function startMusic() {
    // the browser checks have no ears and need their frames: music only when a check asks for it
    if (music || (G.navigator && G.navigator.webdriver && !G.TIDEFALL_MUSIC)) return;
    if (!context()) return;
    if (AC.state === 'suspended') AC.resume();
    // the music goes through what the world does to it: a filter to muffle it, a gain to duck it, and a drone beside it
    const lp = AC.createBiquadFilter(),
      dip = AC.createGain(), // the music stepping back for a moment that matters
      duck = AC.createGain(),
      drone = AC.createGain();
    lp.type = 'lowpass';
    lp.frequency.value = 18000;
    lp.connect(duck);
    duck.connect(dip);
    dip.connect(bus.music);
    drone.gain.value = 0;
    drone.connect(bus.music);
    for (const [f, d] of [
      [55, -6],
      [55, 6],
      [82.4, 0],
      [110, 4],
    ]) {
      const o = AC.createOscillator();
      o.frequency.value = f;
      o.detune.value = d;
      o.connect(drone);
      o.start();
    }
    musicFx = { lp, duck, dip, drone, out: lp };
    music = musicPlayer(
      AC,
      lp,
      () => ({ pick: vibe, warm }),
      P => (key = { root: P.root, mode: P.mode }),
    );
    const tick = () => (!heard('music') ? music.skip(AC.currentTime + 0.1) : music.schedule(AC.currentTime + 1.6));
    tick();
    setInterval(tick, 250);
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
    busOff: b => !!off[b],
    setBusOff(b, on) {
      if (!BUSES.includes(b)) return;
      off[b] = !!on;
      syncGains();
      save();
    },
    muted: () => muted,
    setMuted(on) {
      muted = !!on;
      syncGains();
      save();
    },
    startMusic,
    // how many steps of music have been scheduled (for the checks)
    musicSteps: () => (music ? music.steps() : 0),
    // the key the interface plays in: the music's, once there is music
    key: () => Object.assign({}, key),
    // how far the music is stepping back now, 1 for not at all (for the checks)
    dip: () => (musicFx ? musicFx.dip.gain.value : 1),
    VIBES: VIBE_ORDER,
    vibeName: v => VIBE_NAMES[v || vibe],
    vibe: () => vibe,
    setVibe(v) {
      if (!VIBE_NAMES[v]) return;
      vibe = v;
      save();
    },
    // the world, as the page sees it: the warming (which chooses the vibe when the player leaves it to the world, and
    // darkens every vibe), the weather now, and the decision waiting
    setWorld(w, now, decision) {
      warm = +w || 0;
      weather = now || null;
      waiting = decision || null;
    },
    WORLD: Object.keys(WORLD),
    // what is near the middle of the view: { kind: [how much, 0 to 1, after the camera's distance; side, -1 to 1] }
    SOURCES,
    NEAR,
    setNear(n) {
      nearNow = n || {};
    },
    near: () => nearNow,
    // what the world is doing to the sound now (for the checks)
    worldNow,
    // a scene, rendered offline: the music, the sea and the weather as an event arrives at `at` seconds and lasts. Mixed
    // at the game's default levels. For listening to what an event does to the whole sound.
    renderScene(v, secs, w, id, at = 8, clicks = [], nearBy = null) {
      const O = G.OfflineAudioContext || G.webkitOfflineAudioContext,
        ctx = new O(2, Math.round(44100 * secs), 44100),
        noise = noiseOf(ctx),
        out = ctx.createGain(),
        mus = ctx.createGain(),
        amb = ctx.createGain(),
        fx = ctx.createGain(),
        lp = ctx.createBiquadFilter(),
        duck = ctx.createGain();
      out.gain.value = 2.5; // the game's master is quiet for a desk; a clip is for listening
      out.connect(ctx.destination);
      for (const [g, b] of [
        [mus, 'music'],
        [amb, 'amb'],
        [fx, 'fx'],
      ]) {
        g.gain.value = MASTER * LEVELS[b] * LEVELS[b];
        g.connect(out);
      }
      lp.frequency.value = 18000;
      lp.connect(duck);
      duck.connect(mus);
      const B = makeBeds(ctx, amb, noise),
        W = WORLD[id] || {},
        m = Object.assign({ muffle: 0, duck: 0 }, W.music);
      for (const k in W.beds || {}) B[k].gain.setTargetAtTime(W.beds[k] * B[k].top, at, 2.5);
      lp.frequency.setTargetAtTime(18000 * Math.pow(0.01, m.muffle), at, 1.5);
      duck.gain.setTargetAtTime(1 - m.duck, at, 2);
      if (CUES[id]) CUES[id](kit(ctx, fx, noise, at));
      // the interface's sounds at their times, in whatever key the music is in by then
      let K = key;
      const p = musicPlayer(
        ctx,
        lp,
        () => ({ pick: v, warm: w }),
        P => (K = { root: P.root, mode: P.mode }),
      );
      const ahead = t => {
        p.schedule(Math.min(t + 1.6, secs - 4));
        for (const [ct, n] of clicks) if (ct >= t && ct < t + 1) CUES[n](kit(ctx, fx, noise, ct, K));
        if (nearBy) for (let q = 0; q < 4; q++) islandTick(ctx, B, amb, noise, t + q * 0.25, nearBy, uneaseOf(w), 0, 0.25);
        if (t + 1 < secs) ctx.suspend(t + 1).then(() => (ahead(t + 1), ctx.resume()));
      };
      ahead(0);
      return ctx.startRendering();
    },
    // a clip of effects in a row, rendered offline: for listening, and for the checks
    renderCues(names, gap = 1.2, tail = 4, K = key) {
      const O = G.OfflineAudioContext || G.webkitOfflineAudioContext,
        len = names.reduce((a, n) => a + (CUE_LEN[n] || 2.5) + gap, 0) + tail,
        ctx = new O(2, Math.round(44100 * len), 44100),
        noise = noiseOf(ctx),
        times = [];
      let t = 0.3;
      for (const n of names) {
        times.push(t);
        CUES[n](kit(ctx, ctx.destination, noise, t, K));
        t += (CUE_LEN[n] || 2.5) + gap;
      }
      return ctx.startRendering().then(b => ({ b, times }));
    },
    stageOf,
    // a clip of a vibe, rendered offline: for listening away from the game, and for the checks. warmAt is the warming,
    // or a function of the time in seconds, so a clip can walk through the world's stages.
    render(v, secs, warmAt = 0) {
      const O = G.OfflineAudioContext || G.webkitOfflineAudioContext,
        ctx = new O(2, Math.round(44100 * secs), 44100),
        p = musicPlayer(ctx, ctx.destination, t => ({ pick: v, warm: typeof warmAt === 'function' ? warmAt(t) : warmAt }));
      // schedule a little ahead as the clip renders, as the live game does, so the cost to render it is the cost to play it
      const ahead = at => {
        p.schedule(Math.min(at + 1.6, secs - 4));
        if (at + 1 < secs) ctx.suspend(at + 1).then(() => (ahead(at + 1), ctx.resume()));
      };
      ahead(0);
      return ctx.startRendering();
    },
    // cues the page asked for that were not there (for the checks)
    asked: () => [...asked],
    // the bus gains as they are now (for the checks; empty before the first sound)
    gains: () => (AC ? Object.fromEntries(['master', ...BUSES].map(b => [b, bus[b].gain.value])) : {}),
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
