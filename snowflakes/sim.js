'use strict';
// The reaction vessel: a grid of squares, one particle per square.
//
// The vessel starts EMPTY. Low states appear one by one, each growing from the
// centre of its square. Only once they are all there does the chemistry begin.
//
// Each square holds a state and some HEAT (free energy, in q). Heat spreads to
// neighbouring squares and slowly leaks away. A resting particle tries each of
// its transitions at the Arrhenius rate for its square's temperature. A
// positive transition pours its energy into the square as the new layers grow;
// a negative one has to find that energy in the square first.
//
// No drawing in here — the browser renders it, node tests it.

const Sim = (() => {
  const C = typeof Chem !== 'undefined' ? Chem : require('./chemistry.js');

  const DIFFUSION = 1.1;    // how fast heat spreads, squares² per second
  const LEAK = 0.10;        // fraction of heat lost per second
  const SPARK = 40;         // q poured in by one spark
  const SPARK_RADIUS = 1.3; // squares
  const EMERGE_SECONDS = 5; // the low states appear over about this long

  // An empty square: no layers. Not a state on the map — nothing reacts to or
  // from it. Particles only arrive from it and are pumped back to it.
  const VOID = { id: 'void', index: -1, name: 'Empty', layers: [], mask: 0, E: 0, out: [] };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function create(cols, rows, seed = 1) {
    const n = cols * rows;
    const rand = mulberry32(seed);
    const sim = {
      cols, rows, n, rand,
      time: 0,
      state: new Uint8Array(n),        // index into Chem.STATES
      heat: new Float32Array(n),       // q
      scratch: new Float32Array(n),
      trans: new Array(n).fill(null),  // transition under way, or null
      progress: new Float32Array(n),   // 0..1 through that transition
      absent: new Uint8Array(n),       // 1 while the square has no particle yet
      wait: new Float32Array(n),       // seconds until a square appears or is pumped
      emerging: false,                 // true while low states are still appearing
      pumping: false,                  // true while pump() is emptying the vessel
      lastChange: 0,                   // sim time of the last transition start
      given: 0, taken: 0, leaked: 0, injected: 0,
    };
    sow(sim);
    return sim;
  }

  // Empty the vessel and schedule a low state to appear in every square.
  function sow(sim) {
    for (let i = 0; i < sim.n; i++) {
      sim.state[i] = C.LOW_STATES[(sim.rand() * C.LOW_STATES.length) | 0].index;
      sim.absent[i] = 1;
      sim.wait[i] = 0.8 + sim.rand() * EMERGE_SECONDS;
      sim.heat[i] = 0; sim.trans[i] = null; sim.progress[i] = 0;
    }
    sim.emerging = true; sim.pumping = false;
    sim.lastChange = sim.time;
  }

  // Send energy in at (cx, cy), in square coordinates.
  function inject(sim, cx, cy, amount = SPARK, radius = SPARK_RADIUS) {
    const w = new Float32Array(sim.n);
    let total = 0;
    for (let y = 0, i = 0; y < sim.rows; y++) {
      for (let x = 0; x < sim.cols; x++, i++) {
        const d2 = (x - cx) ** 2 + (y - cy) ** 2;
        total += w[i] = Math.exp(-d2 / (radius * radius));
      }
    }
    for (let i = 0; i < sim.n; i++) sim.heat[i] += amount * w[i] / total;
    sim.injected += amount;
    sim.lastChange = sim.time;
  }

  // Outside energy strips every particle away, sweeping from the edge of the
  // vessel inwards. Ends empty and cold, and a fresh set of low states follows.
  function pump(sim) {
    const cx = (sim.cols - 1) / 2, cy = (sim.rows - 1) / 2;
    const far = Math.hypot(cx, cy) || 1;
    for (let y = 0, i = 0; y < sim.rows; y++) {
      for (let x = 0; x < sim.cols; x++, i++) {
        const edgeFirst = 1 - Math.hypot(x - cx, y - cy) / far;
        sim.wait[i] = 0.05 + edgeFirst * 2.2 + sim.rand() * 0.25;
      }
    }
    sim.pumping = true;
  }

  function startPumpedDrop(sim, i) {
    if (sim.absent[i]) return;
    const from = C.STATES[sim.state[i]];
    const seconds = Math.max(1, from.layers.length * C.LAYER_SECONDS * 0.5);
    sim.trans[i] = { from, to: VOID, sign: -1, barrier: 0, dE: 0, seconds, pumped: true };
    sim.progress[i] = 0;
  }

  function startAppearing(sim, i) {
    const to = C.STATES[sim.state[i]];
    sim.trans[i] = { from: VOID, to, sign: +1, barrier: 0, dE: 0, seconds: C.LAYER_SECONDS * 1.6, pumped: true };
    sim.progress[i] = 0;
    sim.lastChange = sim.time;
  }

  function step(sim, dt) {
    const { n, cols, rows, heat, scratch, state, trans, progress, absent, rand } = sim;
    sim.time += dt;

    // 1. Transitions under way.
    for (let i = 0; i < n; i++) {
      const t = trans[i];
      if (!t) continue;
      const dp = Math.min(dt / t.seconds, 1 - progress[i]);
      progress[i] += dp;
      if (t.dE < 0) { heat[i] -= t.dE * dp; sim.given -= t.dE * dp; }  // gives off as it grows
      if (progress[i] >= 1 - 1e-6) {
        if (t.to === VOID) absent[i] = 1; else { state[i] = t.to.index; absent[i] = 0; }
        trans[i] = null; progress[i] = 0;
        if (t.pumped) sim.lastChange = sim.time;
      }
    }

    if (sim.pumping) {
      // 2a. The pump: no chemistry, just the forced sweep back to low states.
      let busy = false;
      for (let i = 0; i < n; i++) {
        heat[i] *= Math.exp(-3 * dt);
        if (sim.wait[i] > 0) {
          sim.wait[i] -= dt;
          if (sim.wait[i] <= 0) startPumpedDrop(sim, i);
          busy = true;
        } else if (trans[i]) busy = true;
      }
      if (!busy) sow(sim);
      return;
    }

    // 2b. Low states still arriving in an empty vessel.
    if (sim.emerging) {
      let waiting = false;
      for (let i = 0; i < n; i++) {
        if (!absent[i]) continue;
        waiting = true;
        if (!trans[i] && (sim.wait[i] -= dt) <= 0) startAppearing(sim, i);
      }
      if (!waiting) sim.emerging = false;
    }

    // 2c. Resting particles try their transitions.
    for (let i = 0; i < n; i++) {
      if (trans[i] || absent[i]) continue;
      const T = heat[i] / C.HEAT_CAPACITY;
      if (T <= 1e-6) continue;
      const out = C.STATES[state[i]].out;
      let total = 0;
      for (const t of out) if (t.dE <= heat[i]) total += C.rate(t, T);
      if (total <= 0 || rand() >= 1 - Math.exp(-total * dt)) continue;
      let pick = rand() * total, chosen = null;
      for (const t of out) {
        if (t.dE > heat[i]) continue;
        chosen = t;
        if ((pick -= C.rate(t, T)) <= 0) break;
      }
      if (chosen.dE > 0) { heat[i] -= chosen.dE; sim.taken += chosen.dE; }  // consumes up front
      trans[i] = chosen; progress[i] = 0;
      sim.lastChange = sim.time;
    }

    // 3. Heat spreads (insulated walls) and leaks.
    const k = Math.min(DIFFUSION * dt, 0.2);
    const keep = Math.exp(-LEAK * dt);
    for (let y = 0, i = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++, i++) {
        const h = heat[i];
        let flow = 0;
        if (x > 0) flow += heat[i - 1] - h;
        if (x < cols - 1) flow += heat[i + 1] - h;
        if (y > 0) flow += heat[i - cols] - h;
        if (y < rows - 1) flow += heat[i + cols] - h;
        scratch[i] = h + k * flow;
      }
    }
    for (let i = 0; i < n; i++) {
      sim.leaked += scratch[i] * (1 - keep);
      heat[i] = scratch[i] * keep;
    }
  }

  // Everything the vessel holds: heat plus the potential still locked in states
  // (a particle mid-transition counts the share it has not yet given off).
  function totalEnergy(sim) {
    let e = 0;
    for (let i = 0; i < sim.n; i++) {
      e += sim.heat[i] + C.STATES[sim.state[i]].E;   // a square still to appear already owns its E
      const t = sim.trans[i];
      if (t && !t.pumped) e += t.dE < 0 ? t.dE * sim.progress[i] : t.dE;
    }
    return e;
  }

  function census(sim) {
    const counts = Object.fromEntries(C.STATES.map(s => [s.id, 0]));
    for (let i = 0; i < sim.n; i++) if (!sim.absent[i]) counts[C.STATES[sim.state[i]].id]++;
    return counts;
  }

  return { create, sow, inject, pump, step, totalEnergy, census, VOID, DIFFUSION, LEAK, SPARK, SPARK_RADIUS, EMERGE_SECONDS };
})();

if (typeof module !== 'undefined') module.exports = Sim;
