'use strict';
// SOUND (key S, or the list of features). The reaction, made audible. All of
// it is synthesised with the Web Audio API; there are no audio files.
//
// Browsers do not let a page make sound before the first click, tap or key
// press, so it is silent until then, and fades in over a few seconds.
//
// Four voices, all shaped by what is on screen:
//
//   the BED     a soft hiss for the static. It is duller over open water and
//               brighter and a little louder the more rock is in view, and
//               the further in you zoom.
//   PLUCKS      a small note when a burst of energy lands on screen. Louder
//               the more energy; to the left or right as it is on screen;
//               higher the higher up the screen it lands (a five-note scale,
//               so that whatever falls together sits well together). About two
//               a second at most. A click or tap of your own is a low one.
//   the SWELL   a quiet low chord that rises each time the crystals' pulse
//               reaches the crystallised snowflake nearest the middle of the
//               screen (every 2.4 s), louder the more of what is in view is
//               crystallised.
//   TICKS       faint grains of noise as snowflakes grow (higher) and shed
//               (lower): how many a second follows how many in view are
//               changing, up to a limit.
//
// Switching the feature off silences it and suspends the audio; switching it
// on resumes. Pausing (Space), hiding the tab, or the page stalling hushes it.
//
// Cost: nothing is made per frame. Each step it looks at a stretch of the
// snowflakes (about 250 of 9,000; all of them over SWEEP seconds), a
// different stretch each time, to keep a running count of what is in view;
// every voice is a fixed pool of nodes made once.
//
// Tunables are the constants just below. Levels are gains (1 = full scale)
// before the limiter; nobody has tuned them by ear on more than a guess, so
// they are the first thing to adjust.
//
// build(), pluck(), tick() and tune() take the audio context (or the engine
// build() returns) and a time, so the same code can be rendered off line.

(() => {
  const MASTER = 0.7;              // everything, after the limiter
  const FADE_IN = 2.5;             // seconds it takes to come up after the first gesture
  const BED = 0.075;               // the hiss, at its loudest
  const BED_CUT = [420, 2600];     // its brightness: low-pass in Hz over open water, and over solid rock
  const SHIMMER = 0.012;           // a thin band of hiss high up, over rock only
  const SHIMMER_HZ = 4300;
  const PLUCK = 0.14;              // a note for a burst, at its loudest
  const PLUCK_GAP = [0.22, 0.8];   // seconds between plucks, least and most (drawn at random each time)
  const PLUCK_FADES = [0.22, 0.5]; // how long a note rings: a weak burst, a strong one (time constant, seconds)
  const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];   // A minor pentatonic, bottom of the screen to top
  const THUMP = [110, 0.2];        // your own click: its note (Hz) and level
  const SWELL = 0.085;             // the crystals' chord, at its loudest
  const SWELL_HZ = 110;            // its root (A); a fifth and an octave sit above it
  const TICK = 0.07;               // a grain of growing or shedding, at its loudest
  const TICKS_MAX = 11;            // the most of them in a second
  const TICKS_PER = 0.55;          // times the square root of the changes a second in view = ticks a second
  const TICK_HZ = { grow: [2600, 5200], shed: [900, 1900] };
  const PAN = 0.75;                // how far to one side the edge of the screen is, 0..1
  const SWEEP = 1.2;               // seconds it takes to look once at every snowflake (a stretch of them each step)
  const SAMPLE_MOST = 2000;        // but never more than this many in one step
  const PACKED = 1.6;              // snowflakes per spacing² where the screen is all rock
  const NOISE_SECONDS = 3;         // length of the loop of noise everything hissy is cut from
  const PLUCKS = 6, TICKERS = 4;   // voices in each pool

  // ------------------------------------------------------------ the engine

  // Make every node, on any audio context (a live one or an off-line one),
  // all silent. Returns the engine: the nodes the functions below play.
  function build(ac) {
    const E = { ac, nextPluck: 0, nextTick: 0, plucks: [], tickers: [] };
    E.out = ac.createGain(); E.out.gain.value = MASTER;
    E.limiter = ac.createDynamicsCompressor();
    E.limiter.threshold.value = -16; E.limiter.knee.value = 10; E.limiter.ratio.value = 8;
    E.limiter.attack.value = 0.004; E.limiter.release.value = 0.25;
    E.hush = ac.createGain(); E.hush.gain.value = 0;           // 0: silent. Raised once there has been a gesture
    E.hush.connect(E.limiter); E.limiter.connect(E.out); E.out.connect(ac.destination);

    // a loop of soft (pink) noise, different in each ear
    const frames = Math.floor(ac.sampleRate * NOISE_SECONDS);
    const noise = ac.createBuffer(2, frames, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = noise.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let n = 0; n < frames; n++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.0990460; b1 = 0.96300 * b1 + white * 0.2965164; b2 = 0.57000 * b2 + white * 1.0526913;
        data[n] = (b0 + b1 + b2 + white * 0.1848) * 0.22;
      }
      for (let n = 0; n < 2000; n++) { const k = n / 2000; data[n] = data[n] * k + data[frames - 2000 + n] * (1 - k); }   // no click at the join
    }
    const loop = offset => {
      const src = ac.createBufferSource();
      src.buffer = noise; src.loop = true; src.loopEnd = (frames - 2000) / ac.sampleRate;
      src.start(0, offset);
      return src;
    };

    // the bed
    const bed = loop(0);
    E.bedLow = ac.createBiquadFilter(); E.bedLow.type = 'lowpass'; E.bedLow.frequency.value = BED_CUT[0]; E.bedLow.Q.value = 0.4;
    const bedHigh = ac.createBiquadFilter(); bedHigh.type = 'highpass'; bedHigh.frequency.value = 90;
    E.bedGain = ac.createGain(); E.bedGain.gain.value = 0;
    bed.connect(E.bedLow); E.bedLow.connect(bedHigh); bedHigh.connect(E.bedGain); E.bedGain.connect(E.hush);
    const band = ac.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = SHIMMER_HZ; band.Q.value = 1.1;
    E.shimmerGain = ac.createGain(); E.shimmerGain.gain.value = 0;
    bed.connect(band); band.connect(E.shimmerGain); E.shimmerGain.connect(E.hush);

    // the swell: root, a root a hair sharp (so it breathes), a fifth, an octave
    const swellLow = ac.createBiquadFilter(); swellLow.type = 'lowpass'; swellLow.frequency.value = 700;
    E.swellGain = ac.createGain(); E.swellGain.gain.value = 0;
    for (const [ratio, level] of [[1, 0.5], [1.004, 0.35], [1.5, 0.3], [2, 0.16]]) {
      const osc = ac.createOscillator(), g = ac.createGain();
      osc.type = 'sine'; osc.frequency.value = SWELL_HZ * ratio; g.gain.value = level;
      osc.connect(g); g.connect(swellLow); osc.start();
    }
    swellLow.connect(E.swellGain); E.swellGain.connect(E.hush);

    // plucks: oscillators that are always running, silent until played
    for (let k = 0; k < PLUCKS; k++) {
      const osc = ac.createOscillator(), low = ac.createBiquadFilter(), gain = ac.createGain(), pan = ac.createStereoPanner();
      osc.type = 'triangle'; osc.frequency.value = SCALE[0];
      low.type = 'lowpass'; low.frequency.value = 2400;
      gain.gain.value = 0;
      osc.connect(low); low.connect(gain); gain.connect(pan); pan.connect(E.hush); osc.start();
      E.plucks.push({ osc, gain, pan });
    }

    // ticks: the same noise through a narrow band each, silent until played
    for (let k = 0; k < TICKERS; k++) {
      const src = loop(0.37 * (k + 1)), band = ac.createBiquadFilter(), gain = ac.createGain(), pan = ac.createStereoPanner();
      band.type = 'bandpass'; band.frequency.value = 3000; band.Q.value = 5;
      gain.gain.value = 0;
      src.connect(band); band.connect(gain); gain.connect(pan); pan.connect(E.hush);
      E.tickers.push({ band, gain, pan });
    }
    return E;
  }

  // One note. `level` 0..1 of PLUCK; `pan` -1..1; `fades`: how long it rings (time constant, seconds).
  function pluck(E, when, hz, level, pan, fades) {
    const v = E.plucks[E.nextPluck]; E.nextPluck = (E.nextPluck + 1) % E.plucks.length;
    v.osc.frequency.setValueAtTime(hz, when);
    v.pan.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), when);
    const g = v.gain.gain;
    g.cancelScheduledValues(when);
    g.setTargetAtTime(level, when, 0.004);              // up in a few milliseconds
    g.setTargetAtTime(0, when + 0.018, fades);          // and away
  }

  // One grain. `kind` 'grow' or 'shed'; `where` 0..1 picks its pitch within that kind's range.
  function tick(E, when, kind, where, level, pan) {
    const v = E.tickers[E.nextTick]; E.nextTick = (E.nextTick + 1) % E.tickers.length;
    const range = TICK_HZ[kind];
    v.band.frequency.setValueAtTime(range[0] * Math.pow(range[1] / range[0], where), when);
    v.pan.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), when);
    const g = v.gain.gain;
    g.cancelScheduledValues(when);
    g.setTargetAtTime(level * 6, when, 0.002);          // the band is narrow, so it needs the lift
    g.setTargetAtTime(0, when + 0.006, 0.02);
  }

  // Set the two continuous voices. `rock` 0..1: how much of the screen is
  // rock; `zoom` 1..4; `beat` 0..1: the crystals' pulse at the middle of the
  // screen; `crystal` 0..1: the share of what is in view that is crystallised.
  function tune(E, when, rock, zoom, beat, crystal) {
    const near = (zoom - 1) / 3;                        // 0 right out, 1 right in
    rock = Math.pow(rock, 0.6);                         // a third of the screen as rock is already well on the way
    const cut = BED_CUT[0] * Math.pow(BED_CUT[1] / BED_CUT[0], Math.min(1, 0.85 * rock + 0.15 * near)) * (1 + 0.25 * near);
    E.bedLow.frequency.setTargetAtTime(cut, when, 0.5);
    E.bedGain.gain.setTargetAtTime(BED * (0.5 + 0.38 * rock + 0.12 * near), when, 0.5);
    E.shimmerGain.gain.setTargetAtTime(SHIMMER * rock * (0.6 + 0.4 * near), when, 0.5);
    E.swellGain.gain.setTargetAtTime(SWELL * beat * Math.sqrt(crystal) * Math.min(1, 2 * rock), when, 0.14);
  }

  // ------------------------------------------------- the feature, on the page

  let E = null;                 // the engine, once there has been a gesture
  let gestured = false, paused = false, lastDraw = 0, heard = false, suspendTimer = 0;
  // the running count of what is in view (one sweep through every slot at a time)
  let cursor = 0, seen = 0, crystals = 0, growing = 0, shedding = 0;
  let rock = 0, crystal = 0, grows = 0, sheds = 0;       // what the last full sweep found
  let seenBurst = null, nextPluckAt = 0, sinceTune = 0, anchor = -1, nearest = -1, nearestAway = Infinity, lastStep = 0;
  const spot = [0, 0];

  const feature = {
    id: 'sound', name: 'Sound (starts on your first click or key)', stage: 'over', order: 90, key: 's',
    build, pluck, tick, tune,
    get engine() { return E; },
    get hears() { return { rock, crystal, grows, sheds }; },   // what it last found in view

    init() {
      const gesture = () => { gestured = true; lastDraw = performance.now(); sync(); };
      for (const type of ['pointerdown', 'keydown', 'touchend']) addEventListener(type, gesture, { capture: true, passive: true });
      World.onChange(() => { if (World.isOn('sound')) lastDraw = performance.now(); sync(); });   // switched on or off
      document.addEventListener('visibilitychange', sync);      // the tab was hidden or shown
      setInterval(() => { if (E && heard && performance.now() - lastDraw > 500) sync(); }, 300);   // the page stopped drawing
      // your own click sends energy in: a low note where you clicked
      const stage = document.getElementById('stage');
      if (stage) stage.addEventListener('click', e => {
        if (E && heard) pluck(E, E.ac.currentTime, THUMP[0], THUMP[1], (e.clientX / innerWidth * 2 - 1) * PAN, 0.45);
      });
    },

    bind(sim) {
      cursor = seen = crystals = growing = shedding = 0;
      seenBurst = sim.lastBurst; anchor = nearest = -1; nearestAway = Infinity;
    },

    step(sim, dt, ctx) {
      // -- count what is in view, a stretch of the slots at a time
      const halfW = ctx.view[0] / 2, halfH = ctx.view[1] / 2;
      const midX = ctx.origin[0] + halfW, midY = ctx.origin[1] + halfH;
      // (by the clock, not by the step: a machine that falls behind still gets the whole picture in SWEEP seconds)
      const clock = performance.now(), since = Math.min(1, (clock - lastStep) / 1000);
      lastStep = clock;
      for (let n = Math.min(SAMPLE_MOST, sim.high, Math.ceil(sim.high * since / SWEEP)); n > 0; n--) {
        const i = cursor;
        if (++cursor >= sim.high) {                       // a whole sweep: that is the picture
          cursor = 0;
          rock = Math.min(1, seen / (4 * halfW * halfH * PACKED));
          crystal = seen ? crystals / seen : 0;
          grows = growing; sheds = shedding; anchor = nearest;
          seen = crystals = growing = shedding = 0; nearest = -1; nearestAway = Infinity;
        }
        const t = sim.trans[i];
        if (sim.absent[i] && !t) continue;
        let dx = sim.x[i] - midX, dy = sim.y[i] - midY;
        dx -= Math.round(dx / sim.width) * sim.width; dy -= Math.round(dy / sim.height) * sim.height;
        if (dx < -halfW || dx > halfW || dy < -halfH || dy > halfH) continue;
        seen++;
        if (sim.crystal[i] > 0.5) {
          crystals++;
          if (dx * dx + dy * dy < nearestAway) { nearestAway = dx * dx + dy * dy; nearest = i; }   // the one nearest the middle of the screen
        }
        if (t) { if (t.sign > 0) growing++; else shedding++; }
      }
      if (!E || !heard) { seenBurst = sim.lastBurst; return; }
      const now = E.ac.currentTime;

      // -- a burst landed: a note, if it is on screen and the last note was not just now
      if (sim.lastBurst !== seenBurst) {
        seenBurst = sim.lastBurst;
        if (seenBurst && now >= nextPluckAt) {
          ctx.toScreen(seenBurst.x, seenBurst.y, spot);
          const sx = spot[0] / ctx.W, sy = spot[1] / ctx.H;
          if (sx > -0.08 && sx < 1.08 && sy > -0.08 && sy < 1.08) {
            const strength = Math.sqrt(Math.min(1, seenBurst.q / 48));
            const row = Math.max(0, Math.min(SCALE.length - 1, Math.floor((1 - sy) * SCALE.length + Math.random() * 1.6 - 0.8)));
            pluck(E, now + Math.random() * dt, SCALE[row] * (strength > 0.75 ? 0.5 : 1), PLUCK * (0.3 + 0.7 * strength),
                  (sx * 2 - 1) * PAN, PLUCK_FADES[0] + (PLUCK_FADES[1] - PLUCK_FADES[0]) * strength);
            nextPluckAt = now + PLUCK_GAP[0] + Math.random() * (PLUCK_GAP[1] - PLUCK_GAP[0]);
          }
        }
      }

      // -- growing and shedding: grains, as many a second as the changes in view call for
      const changes = (grows + sheds) / 0.9;                    // a change lasts a little under a second
      const rate = Math.min(TICKS_MAX, TICKS_PER * Math.sqrt(changes));
      if (Math.random() < rate * dt) {
        const kind = Math.random() * (grows + sheds) < grows ? 'grow' : 'shed';
        tick(E, now + Math.random() * dt, kind, Math.random(), TICK * (0.45 + 0.55 * Math.random()) * (0.7 + 0.1 * ctx.zoom),
             (Math.random() * 2 - 1) * PAN);
      }

      // -- the bed and the swell, ten times a second
      if ((sinceTune += dt) >= 0.1) {
        sinceTune = 0;
        // the crystals' pulse, as the crystallised snowflake nearest the middle of the screen feels it
        // (the one the last sweep found; if it has gone since, silence until the next)
        const there = anchor >= 0 && anchor < sim.high && !sim.absent[anchor] && sim.crystal[anchor] > 0.5;
        tune(E, now, rock, ctx.zoom, there ? Sim.pulse(sim, anchor) : 0, crystal);
      }
    },

    // (runs every frame while switched on, paused or not)
    draw(ctx) {
      lastDraw = performance.now();
      if (paused !== ctx.paused || !heard) { paused = ctx.paused; sync(); }
    },
  };

  // Bring the sound to where it should be: heard, hushed, or suspended.
  function sync() {
    const on = World.isOn('sound'), fresh = performance.now() - lastDraw < 500;
    const want = gestured && on && !paused && !document.hidden && fresh;
    if (want && !E) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      E = build(new AC());
    }
    if (!E) return;
    const now = E.ac.currentTime, hush = E.hush.gain;
    if (want) {
      clearTimeout(suspendTimer);
      if (E.ac.state === 'suspended') E.ac.resume();
      if (!heard) { hush.cancelScheduledValues(now); hush.setTargetAtTime(1, now, (E.started ? 0.5 : FADE_IN) / 3); }
      heard = true; E.started = true;
    } else if (heard) {
      heard = false;
      hush.cancelScheduledValues(now); hush.setTargetAtTime(0, now, 0.05);
      // paused: stay ready. Switched off, hidden or stalled: stop the audio clock too, once it has faded
      if (!on || document.hidden || !fresh) {
        clearTimeout(suspendTimer);
        suspendTimer = setTimeout(() => { if (!heard && E.ac.state === 'running') E.ac.suspend(); }, 400);
      }
    }
  }

  World.add(feature);
})();
