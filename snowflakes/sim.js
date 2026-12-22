'use strict';
// The reaction vessel: particles scattered anywhere, in a field of heat.
//
// Distances are measured in SPACINGS — the typical gap between particles — so
// the vessel is the same whatever the screen size. A particle stays where it
// was born, but it can be born anywhere, and particles may overlap.
//
// HEAT (free energy, in q) lives on a fine grid. It spreads, and it leaks
// away. A resting particle tries each of its transitions at the rate the
// chemistry gives for the temperature around it:
//   - GROWING takes energy out of the heat around it and stores it.
//   - SHEDDING is a decay, and it is how new particles are made: the layers
//     that leave do not vanish, they come down nearby as a particle of their
//     own. Most of the stored energy returns as heat, which can tip the
//     neighbours into shedding too.
//   - KINDLING: where two particles sit close together a third is very likely
//     to appear beside them, completing a tight triangle. Doing so spends
//     most of the pair's potential to kindle again, and the newcomer inherits
//     a little less than they had. So a structure packs tightly, keeps
//     spawning at its edge, and spreads more slowly the larger it gets.
//   - HARDENING: a particle that rests in a crystal, or holds many layers,
//     slowly sets. The further set, the less it reacts; fully set it is
//     ROCK, and for a while nothing happens to it at all. Then it crumbles
//     back to an ordinary particle.
//   - A lone single layer eventually EVAPORATES, which is how particles end.
//   - Where particles are crowded they CRYSTALLISE: members no longer
//     evaporate, they bank some of the heat that reaches them, and give it
//     back in slow pulses, so a crystal stays active long after it was hit.
// Small random bursts of heat keep arriving from outside, so the vessel never
// settles. A burst is likelier to land where particles are dense, and lands
// harder there; one that lands on empty ground leaves a new particle.
//
// A particle starts small and is larger the more layers it holds.
//
// The vessel starts EMPTY. Particles appear one by one, all in the same low
// state, before the first spark.
//
// No drawing in here — the browser renders it, node tests it.

const Sim = (() => {
  const C = typeof Chem !== 'undefined' ? Chem : require('./chemistry.js');

  const CELL = 0.5;            // heat grid cell, in spacings
  const DIFFUSION = 1.1;       // how fast heat spreads, spacings² per second
  const LEAK = 0.28;           // fraction of heat lost per second
  const SPARK = 90;            // q poured in by the opening spark
  const SPARK_RADIUS = 1.4;    // spacings
  const BURST_HZ = 0.008;       // random bursts per second, per spacing² of vessel
  const BURST_Q = [4, 16];     // q in one random burst on empty ground, smallest to largest
  const BURST_PULL = 0.5;      // a spot's odds of being hit grow with the cube of the crowd there, times this
  const BURST_FULL = 3;        // ...up to this many: past that, every crowd counts the same
  const BURST_POWER = 0.22;    // and this much stronger (up to 3 times)
  const OPEN_GROUND = 1.6;     // a newcomer from outside needs this much clear space: it starts something new
  const BANK_LEAK = 0.1;      // share of a crystal's banked heat lost per second: a crystal has to keep being fed
  const APPEAR_HZ = 0.012;    // snowflakes that simply appear, per second per spacing² of vessel
  const BURST_RADIUS = 0.45;   // spacings
  const ORIGIN = 'burst';      // the low state, and so the colour, everything starts as: the green burst
  const EMERGE_SECONDS = 5;    // the first particles appear over about this long
  const START_CROWD = 0.5;     // particles per spacing² at the start
  const MAX_CROWD = 2.4;       // and the most the vessel will hold
  const REACH = 1;             // a particle feels the heat cells within this many cells of it
  const THROW = [0.42, 0.6];   // how far shed layers land from their parent, spacings
  const ELBOW_ROOM = 0.5;      // shed layers need this much clear space to land
  const EVAPORATE_HZ = 0.1;    // how often a single layer evaporates, unless it is in a crystal that is being fed
  const SIZE = [0.4, 0.15];    // relative size: this much, plus this much per layer
  const GENE = [0.7, 2.6];     // ...times the snowflake's own scale, smallest to largest
  const HARDEN_HZ = 0.035;  // how fast a fully solid snowflake at rest hardens towards rock
  const ROCK_SECONDS = [15, 45]; // how long it then stays rock: no change at all
  const CRYSTAL_RADIUS = 0.8;  // particles this close count as neighbours
  const CRYSTAL_NEEDS = [2, 5]; // neighbours where crystallising begins, and is complete
  const CRYSTAL_SOAK = 0.5;    // share of nearby heat a crystal member banks per second, between pulses
  const PULSE_SECONDS = 2.4;   // one pulse
  const PULSE_GIVE = 2.5;     // share of its bank a member gives back per second at the peak
  const GREED = 3;             // growing is up to this many times likelier in dense heat
  const FED = [0.25, 0.4];     // a crystal member counts as fed with this much banked, or at this temperature
  const KINDLE_RADIUS = 0.62;  // two snowflakes this close can kindle a third
  const KINDLE_HZ = 1.2;       // how often a pair at full potential does
  const KINDLE_PACK = 0.44;    // the third lands this far from each of them: a tight triangle
  const KINDLE_ROOM = 0.36;    // and needs this much clear space from everything else
  const KINDLE_SPENT = 0.45;    // what is left of each parent's potential afterwards
  const KINDLE_INHERIT = 0.62;  // the newcomer's potential, as a share of its parents' average
  const KINDLE_RECOVER = 0.002; // potential regained per second, up to what it was born with

  // An empty spot: no layers. Not a state on the map.
  const VOID = { id: 'void', index: -1, name: 'Empty', layers: [], mask: 0, E: 0, out: [] };
  const byMask = new Map(C.STATES.map(s => [s.mask, s]));

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function create(width, height, seed = 1) {
    const cap = Math.max(8, Math.round(width * height * MAX_CROWD));
    const gw = Math.ceil(width / CELL), gh = Math.ceil(height / CELL);
    const sim = {
      width, height, cap, gw, gh,
      rand: mulberry32(seed),
      time: 0,
      origin: null,                      // the one low state everything starts as
      heat: new Float32Array(gw * gh),   // q per grid cell
      scratch: new Float32Array(gw * gh),
      // particle slots; a slot with absent = 1 and no transition is free
      x: new Float32Array(cap), y: new Float32Array(cap),
      turn: new Float32Array(cap),       // fixed rotation, radians
      gene: new Float32Array(cap),       // how large this one runs, around 1
      size: new Float32Array(cap),       // relative size right now
      crystal: new Float32Array(cap),    // 0..1, how locked into a crystal it is
      bank: new Float32Array(cap),       // q of heat a crystal member is holding
      near: new Uint8Array(cap),         // how many neighbours it had at the last count
      hard: new Float32Array(cap),       // 0..1, how far it has set; at 1 it turns to rock
      rock: new Float32Array(cap),       // seconds of rock left
      potential: new Float32Array(cap),  // 0..1, how ready it is to kindle a neighbour
      born: new Float32Array(cap),       // the potential it started with
      tick: 0,
      state: new Uint8Array(cap),        // index into Chem.STATES
      absent: new Uint8Array(cap).fill(1),
      trans: new Array(cap).fill(null),  // transition under way, or null
      progress: new Float32Array(cap),   // 0..1 through that transition
      wait: new Float32Array(cap),       // seconds until a starting particle appears
      emerging: false,                   // true while the first particles are appearing
      bursting: false,                   // true once random bursts are arriving
      injected: 0, leaked: 0, lost: 0,   // energy in, and the two ways out
      lastBurst: null,
      grows: 0, sheds: 0, births: 0, deaths: 0, kindled: 0,
    };
    sow(sim);
    return sim;
  }

  // Empty the vessel and schedule the first particles, all one low state.
  function sow(sim) {
    const { rand, width, height } = sim;
    sim.origin = C.byId[ORIGIN];
    sim.absent.fill(1); sim.trans.fill(null); sim.progress.fill(0); sim.wait.fill(0);
    const n = Math.min(sim.cap, Math.round(width * height * START_CROWD));
    for (let i = 0; i < n; i++) {
      // scattered, not gridded: each new spot is the best of a few random tries
      let bx = 0, by = 0, best = -1;
      for (let k = 0; k < 10; k++) {
        const px = rand() * width, py = rand() * height;
        let nearest = Infinity;
        for (let j = 0; j < i; j++) nearest = Math.min(nearest, (px - sim.x[j]) ** 2 + (py - sim.y[j]) ** 2);
        if (nearest > best) { best = nearest; bx = px; by = py; }
      }
      place(sim, i, bx, by, sim.origin);
      sim.wait[i] = 0.8 + rand() * EMERGE_SECONDS;
    }
    sim.heat.fill(0);
    sim.injected = sim.leaked = sim.lost = 0;
    sim.emerging = true; sim.bursting = false;
  }

  function place(sim, i, x, y, state, potential = 1) {
    sim.x[i] = x; sim.y[i] = y;
    sim.potential[i] = sim.born[i] = potential;
    sim.turn[i] = sim.rand() * 6.283;
    sim.gene[i] = GENE[0] + (GENE[1] - GENE[0]) * sim.rand() ** 3;   // mostly small, now and then a big one
    sim.hard[i] = 0; sim.rock[i] = 0;
    sim.size[i] = sim.gene[i] * (SIZE[0] + SIZE[1] * state.layers.length);
    sim.lost += sim.bank[i];               // anything a vanished crystal member still held is gone
    sim.crystal[i] = 0; sim.bank[i] = 0;
    sim.state[i] = state.index;
    sim.absent[i] = 1; sim.trans[i] = null; sim.progress[i] = 0; sim.wait[i] = 0;
  }

  const taken = (sim, i) => !sim.absent[i] || sim.trans[i] || sim.wait[i] > 0;

  function freeSlot(sim) {
    for (let i = 0; i < sim.cap; i++) if (!taken(sim, i)) return i;
    return -1;
  }

  // Distance from (x, y) to the nearest particle, ignoring slot `skip`.
  function clearance(sim, x, y, skip = -1) {
    let best = Infinity;
    for (let j = 0; j < sim.cap; j++) {
      if (j === skip || !taken(sim, j)) continue;
      best = Math.min(best, (x - sim.x[j]) ** 2 + (y - sim.y[j]) ** 2);
    }
    return Math.sqrt(best);
  }

  // A particle appears at (x, y), growing from its centre. `fromOutside` says
  // whether the energy it holds is new to the vessel.
  function appear(sim, x, y, state, seconds, fromOutside, potential = 1) {
    const i = freeSlot(sim);
    if (i < 0) return -1;
    place(sim, i, x, y, state, potential);
    sim.trans[i] = { from: VOID, to: state, sign: +1, barrier: 0, stored: 0, heat: 0, seconds, fromOutside };
    sim.births++;
    return i;
  }

  // Pour energy in at (x, y), in spacings.
  function inject(sim, x, y, amount = SPARK, radius = SPARK_RADIUS) {
    const { gw, gh, heat } = sim;
    const r = radius / CELL, cx = x / CELL - 0.5, cy = y / CELL - 0.5;
    const x0 = Math.max(0, Math.floor(cx - 3 * r)), x1 = Math.min(gw - 1, Math.ceil(cx + 3 * r));
    const y0 = Math.max(0, Math.floor(cy - 3 * r)), y1 = Math.min(gh - 1, Math.ceil(cy + 3 * r));
    let total = 0;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) total += Math.exp(-((gx - cx) ** 2 + (gy - cy) ** 2) / (r * r));
    if (total <= 0) return;
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) heat[gy * gw + gx] += amount * Math.exp(-((gx - cx) ** 2 + (gy - cy) ** 2) / (r * r)) / total;
    }
    sim.injected += amount;
  }

  // ---- how a particle touches the heat around it: the block of cells within
  // REACH of the one it sits on

  function block(sim, i) {
    const gx = Math.min(sim.gw - 1, Math.max(0, Math.floor(sim.x[i] / CELL)));
    const gy = Math.min(sim.gh - 1, Math.max(0, Math.floor(sim.y[i] / CELL)));
    return [Math.max(0, gx - REACH), Math.min(sim.gw - 1, gx + REACH), Math.max(0, gy - REACH), Math.min(sim.gh - 1, gy + REACH)];
  }

  function heatNear(sim, i) {
    const [x0, x1, y0, y1] = block(sim, i);
    let sum = 0;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) sum += sim.heat[gy * sim.gw + gx];
    return [sum, (x1 - x0 + 1) * (y1 - y0 + 1)];
  }

  // Temperature at particle i: heat per spacing², over heat capacity.
  function temperature(sim, i) {
    const [sum, cells] = heatNear(sim, i);
    return sum / (cells * CELL * CELL) / C.HEAT_CAPACITY;
  }

  // Move q into (positive) or out of (negative) the block around particle i.
  function exchange(sim, i, q) {
    const [x0, x1, y0, y1] = block(sim, i);
    if (q >= 0) {
      const each = q / ((x1 - x0 + 1) * (y1 - y0 + 1));
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) sim.heat[gy * sim.gw + gx] += each;
    } else {
      const [sum] = heatNear(sim, i), keep = Math.max(0, 1 + q / sum);  // drawn from each cell in proportion
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) sim.heat[gy * sim.gw + gx] *= keep;
    }
  }

  // Chance per second of transition t, given the temperature and the heat
  // within reach. Growing needs its energy to be there, and is likelier the
  // more of it there is (up to GREED times what it needs).
  function odds(t, T, near) {
    if (t.sign < 0) return C.rate(t, T);
    return t.stored <= near ? C.rate(t, T) * Math.min(GREED, near / t.stored) : 0;
  }

  // ---- the three things a resting particle can do

  function grow(sim, i, t) {
    exchange(sim, i, t.heat);              // pays up front
    sim.trans[i] = t; sim.progress[i] = 0; sim.grows++;
  }

  // Shedding: the layers that leave land nearby as a new particle, if there
  // is room. That particle keeps whatever energy its own state stores; the
  // rest of what the parent gives up returns as heat, less the lost share.
  function shed(sim, i, t) {
    const { rand } = sim;
    const child = byMask.get(t.from.mask ^ t.to.mask);
    let bx = 0, by = 0, best = -1;
    for (let k = 0; k < 6; k++) {
      const a = rand() * 6.283, d = THROW[0] + (THROW[1] - THROW[0]) * rand();
      const px = sim.x[i] + Math.cos(a) * d, py = sim.y[i] + Math.sin(a) * d;
      if (px < 0 || py < 0 || px > sim.width || py > sim.height) continue;
      const room = clearance(sim, px, py, i);
      if (room > best) { best = room; bx = px; by = py; }
    }
    const lands = best >= ELBOW_ROOM && appear(sim, bx, by, child, t.seconds, false, 0.5 * sim.potential[i]) >= 0;
    const heat = t.heat - (lands ? child.E : 0);
    sim.trans[i] = { ...t, heat, lost: -t.stored - t.heat };
    sim.progress[i] = 0; sim.sheds++;
  }

  function evaporate(sim, i) {
    const from = C.STATES[sim.state[i]];
    sim.trans[i] = { from, to: VOID, sign: -1, barrier: 0, stored: -from.E, heat: 0, lost: from.E, seconds: C.LAYER_SECONDS * 1.6 };
    sim.progress[i] = 0; sim.deaths++;
  }

  // ---- kindling

  // Every pair of close neighbours may kindle a third snowflake beside them.
  function kindle(sim, dt) {
    const { cap, x, y, absent, potential, born, rand } = sim;
    for (let i = 0; i < cap; i++) {
      if (absent[i] || sim.rock[i] > 0) continue;            // rock kindles nothing
      potential[i] = Math.min(born[i], potential[i] + KINDLE_RECOVER * dt);
      if (potential[i] < 0.02) continue;
      // its ready neighbours (each pair is tried from its lower-numbered member)
      let total = 0;
      for (let j = i + 1; j < cap; j++) {
        if (!absent[j] && !(sim.rock[j] > 0) && (x[i] - x[j]) ** 2 + (y[i] - y[j]) ** 2 < KINDLE_RADIUS * KINDLE_RADIUS) total += potential[j];
      }
      if (total <= 0 || rand() >= 1 - Math.exp(-KINDLE_HZ * potential[i] * total * dt)) continue;
      let pick = rand() * total, j = i + 1;
      for (; j < cap; j++) {
        if (!absent[j] && !(sim.rock[j] > 0) && (x[i] - x[j]) ** 2 + (y[i] - y[j]) ** 2 < KINDLE_RADIUS * KINDLE_RADIUS && (pick -= potential[j]) <= 0) break;
      }
      if (j >= cap) continue;
      // the two spots that make a tight triangle with the pair; take the roomier
      const mx = (x[i] + x[j]) / 2, my = (y[i] + y[j]) / 2, dx = x[j] - x[i], dy = y[j] - y[i];
      const d = Math.hypot(dx, dy) || 1e-6, out = Math.sqrt(Math.max(0.01, KINDLE_PACK * KINDLE_PACK - d * d / 4));
      let bx = 0, by = 0, best = -1;
      for (const side of [-1, 1]) {
        const px = mx - dy / d * out * side, py = my + dx / d * out * side;
        if (px < 0 || py < 0 || px > sim.width || py > sim.height) continue;
        let room = Infinity;
        for (let k = 0; k < cap; k++) {
          if (k === i || k === j || !taken(sim, k)) continue;
          room = Math.min(room, (px - x[k]) ** 2 + (py - y[k]) ** 2);
        }
        if (room > best) { best = room; bx = px; by = py; }
      }
      if (best < KINDLE_ROOM * KINDLE_ROOM) continue;       // no room: the pair keeps its potential
      const parent = rand() < 0.5 ? i : j, layers = C.STATES[sim.state[parent]].layers;
      const kind = C.byId[layers[(rand() * layers.length) | 0]];   // a single layer one of them carries
      const share = KINDLE_INHERIT * (potential[i] + potential[j]) / 2;
      if (appear(sim, bx, by, kind, C.LAYER_SECONDS * 1.6, true, share) < 0) continue;
      potential[i] *= KINDLE_SPENT; potential[j] *= KINDLE_SPENT;
      sim.kindled++;
    }
  }

  // ---- crystals

  // 0..1 through the pulse that sweeps across the vessel, at particle i.
  function pulse(sim, i) {
    const wave = Math.sin(6.283 * (sim.time / PULSE_SECONDS - (sim.x[i] + sim.y[i]) * 0.11));
    return wave > 0 ? wave ** 4 : 0;
  }

  function crystallise(sim, dt) {
    const { cap, x, y, absent, trans, crystal, bank } = sim;
    const recount = sim.tick % 6 === 0;                // neighbours change slowly; count them ten times a second
    for (let i = 0; i < cap; i++) {
      let want = 0;
      if (!absent[i]) {
        if (recount) sim.near[i] = crowd(sim, x[i], y[i], CRYSTAL_RADIUS) - 1;   // not counting itself
        want = Math.min(1, Math.max(0, (sim.near[i] - CRYSTAL_NEEDS[0]) / (CRYSTAL_NEEDS[1] - CRYSTAL_NEEDS[0])));
      }
      crystal[i] += (want - crystal[i]) * (1 - Math.exp(-(want > crystal[i] ? 0.8 : 1.5) * dt));
      if (absent[i] && !trans[i]) crystal[i] = 0;
      // between pulses a member banks heat; on the pulse it gives it back.
      // When the crystal breaks up, whatever is banked spills out.
      const beat = pulse(sim, i);
      if (beat === 0 && crystal[i] > 0.01 && !absent[i]) {
        const [near] = heatNear(sim, i);
        const take = Math.min(near, CRYSTAL_SOAK * crystal[i] * near * dt);
        if (take > 0) { exchange(sim, i, -take); bank[i] += take; }
      }
      if (bank[i] > 0) {
        const drip = bank[i] * (1 - Math.exp(-BANK_LEAK * dt));
        bank[i] -= drip; sim.lost += drip;
        const give = Math.min(bank[i], bank[i] * (PULSE_GIVE * beat * crystal[i] + 1.2 * (1 - crystal[i])) * dt);
        bank[i] -= give;
        if (absent[i] && !trans[i]) sim.lost += give; else exchange(sim, i, give);
      }
    }
  }

  // How many particles sit within `radius` of (px, py).
  function crowd(sim, px, py, radius) {
    let count = 0;
    for (let j = 0; j < sim.cap; j++) {
      if (!sim.absent[j] && (px - sim.x[j]) ** 2 + (py - sim.y[j]) ** 2 < radius * radius) count++;
    }
    return count;
  }

  // ---- one tick

  function step(sim, dt) {
    const { cap, gw, gh, heat, scratch, state, trans, progress, absent, rand } = sim;
    sim.time += dt; sim.tick++;

    // 1. Transitions under way.
    for (let i = 0; i < cap; i++) {
      const t = trans[i];
      if (!t) continue;
      const dp = Math.min(dt / t.seconds, 1 - progress[i]);
      progress[i] += dp;
      if (t.sign < 0) { if (t.heat) exchange(sim, i, t.heat * dp); sim.lost += t.lost * dp; }
      else if (t.fromOutside) sim.injected += t.to.E * dp;
      if (progress[i] >= 1 - 1e-6) {
        if (t.to === VOID) absent[i] = 1; else { state[i] = t.to.index; absent[i] = 0; }
        trans[i] = null; progress[i] = 0;
      }
    }

    // 2. The first particles, arriving in an empty vessel.
    if (sim.emerging) {
      let waiting = false;
      for (let i = 0; i < cap; i++) {
        if (sim.wait[i] <= 0) continue;
        waiting = true;
        if ((sim.wait[i] -= dt) <= 0) {
          sim.wait[i] = 0;
          trans[i] = { from: VOID, to: C.STATES[state[i]], sign: +1, barrier: 0, stored: 0, heat: 0, seconds: C.LAYER_SECONDS * 1.6, fromOutside: true };
          progress[i] = 0; sim.births++;
        }
      }
      if (!waiting) sim.emerging = false;
    }

    // 3. Resting particles set a little harder, and try what they can do.
    for (let i = 0; i < cap; i++) {
      if (absent[i] || trans[i]) continue;
      const here = C.STATES[state[i]];
      if (sim.rock[i] > 0) {                                  // rock: nothing happens to it
        if ((sim.rock[i] -= dt) <= 0) { sim.rock[i] = 0; sim.hard[i] = -1; }  // ...until it crumbles, and is slow to set again
        continue;
      }
      if (sim.bursting) {
        const solid = Math.max(sim.crystal[i], 0.8 * (here.layers.length - 1) / (C.LAYERS.length - 1));
        sim.hard[i] = Math.min(1, sim.hard[i] + HARDEN_HZ * solid * dt);
        if (sim.hard[i] >= 1) { sim.rock[i] = ROCK_SECONDS[0] + (ROCK_SECONDS[1] - ROCK_SECONDS[0]) * rand(); continue; }
      }
      const loose = 1 - 0.8 * Math.max(0, sim.hard[i]);       // the harder set, the less it reacts
      const [near] = heatNear(sim, i);
      const T = temperature(sim, i);
      let total = 0;
      for (const t of here.out) total += odds(t, T, near) * loose;
      // a single layer evaporates unless it is in a crystal that still has energy.
      // (Nothing evaporates before the first spark.)
      const fed = Math.min(1, sim.bank[i] / FED[0] + T / FED[1]);
      const fade = here.layers.length === 1 && sim.bursting ? EVAPORATE_HZ * (1 - sim.crystal[i] * fed) * loose : 0;
      total += fade;
      if (total <= 0 || rand() >= 1 - Math.exp(-total * dt)) continue;
      let pick = rand() * total - fade;
      if (pick < 0) { evaporate(sim, i); continue; }
      let chosen = null;
      for (const t of here.out) {
        const r = odds(t, T, near) * loose;
        if (r <= 0) continue;
        chosen = t;
        if ((pick -= r) <= 0) break;
      }
      sim.hard[i] *= 0.3;                                     // changing shakes most of the set out of it
      if (chosen.sign > 0) grow(sim, i, chosen); else shed(sim, i, chosen);
    }

    // 4. Pairs kindle thirds (checked twenty times a second); crystals bank
    //    and pulse; everyone settles towards the size its layers give it.
    if (sim.bursting && sim.tick % 3 === 0) kindle(sim, dt * 3);
    crystallise(sim, dt);
    for (let i = 0; i < cap; i++) {
      const s = trans[i] && trans[i].to !== VOID ? trans[i].to : C.STATES[state[i]];
      const want = sim.gene[i] * (SIZE[0] + SIZE[1] * s.layers.length);
      sim.size[i] += (want - sim.size[i]) * (1 - Math.exp(-2.5 * dt));
    }

    // 5. Random bursts of energy from outside. Of a handful of random spots,
    //    the crowded ones are far likelier to be hit, and are hit harder, so
    //    energy gathers in a few small groups. On empty ground a burst leaves
    //    a new low particle behind, which is how a new group can begin.
    if (sim.bursting && rand() < 1 - Math.exp(-BURST_HZ * sim.width * sim.height * dt)) {
      let bx = 0, by = 0, dense = 0, total = 0;
      for (let k = 0; k < 14; k++) {
        const px = rand() * sim.width, py = rand() * sim.height, here = crowd(sim, px, py, 0.9);
        const weight = 1 + BURST_PULL * Math.min(here, BURST_FULL) ** 3;
        total += weight;
        if (rand() < weight / total) { bx = px; by = py; dense = here; }   // weighted pick, one pass
      }
      const q = (BURST_Q[0] + (BURST_Q[1] - BURST_Q[0]) * rand() ** 2) * Math.min(3, 1 + BURST_POWER * dense);
      inject(sim, bx, by, q, BURST_RADIUS);
      sim.lastBurst = { x: bx, y: by, q, dense, at: sim.time };
      if (clearance(sim, bx, by) > OPEN_GROUND) {
        appear(sim, bx, by, C.LOW_STATES[(rand() * C.LOW_STATES.length) | 0], C.LAYER_SECONDS * 1.6, true);
      }
    }

    // 5b. Now and then a low snowflake simply appears on open ground. Alone it
    //     will evaporate; if two happen to land close together they kindle.
    if (sim.bursting && rand() < 1 - Math.exp(-APPEAR_HZ * sim.width * sim.height * dt)) {
      const ax = rand() * sim.width, ay = rand() * sim.height;
      if (clearance(sim, ax, ay) > OPEN_GROUND) {
        appear(sim, ax, ay, C.LOW_STATES[(rand() * C.LOW_STATES.length) | 0], C.LAYER_SECONDS * 1.6, true);
      }
    }

    // 6. Heat spreads (insulated walls) and leaks.
    const k = Math.min(DIFFUSION / (CELL * CELL) * dt, 0.2);
    const keep = Math.exp(-LEAK * dt);
    for (let y = 0, c = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++, c++) {
        const h = heat[c];
        let flow = 0;
        if (x > 0) flow += heat[c - 1] - h;
        if (x < gw - 1) flow += heat[c + 1] - h;
        if (y > 0) flow += heat[c - gw] - h;
        if (y < gh - 1) flow += heat[c + gw] - h;
        scratch[c] = h + k * flow;
      }
    }
    for (let c = 0; c < heat.length; c++) {
      sim.leaked += scratch[c] * (1 - keep);
      heat[c] = scratch[c] * keep;
    }
  }

  // Everything the vessel holds: heat, what the particles store, and what
  // the crystals have banked.
  // injected - leaked - lost always equals this.
  function totalEnergy(sim) {
    let e = 0;
    for (let c = 0; c < sim.heat.length; c++) e += sim.heat[c];
    for (let i = 0; i < sim.cap; i++) e += stored(sim, i) + sim.bank[i];
    return e;
  }

  // Energy particle i holds right now, counting a transition part-way through.
  function stored(sim, i) {
    const t = sim.trans[i];
    if (!t) return sim.absent[i] ? 0 : C.STATES[sim.state[i]].E;
    if (t.from === VOID) return t.to.E * sim.progress[i];
    return t.sign > 0 ? t.from.E + t.stored : t.from.E + t.stored * sim.progress[i];
  }

  function census(sim) {
    const counts = Object.fromEntries(C.STATES.map(s => [s.id, 0]));
    for (let i = 0; i < sim.cap; i++) if (!sim.absent[i]) counts[C.STATES[sim.state[i]].id]++;
    return counts;
  }

  // How many particles there are, and their average number of layers.
  function population(sim) {
    let layers = 0, alive = 0, busy = 0;
    for (let i = 0; i < sim.cap; i++) {
      if (sim.trans[i]) busy++;
      if (!sim.absent[i]) { layers += C.STATES[sim.state[i]].layers.length; alive++; }
    }
    return { alive, busy, meanLayers: alive ? layers / alive : 0 };
  }

  return { create, sow, inject, appear, step, temperature, totalEnergy, stored, census, population, pulse, crowd, VOID,
           CELL, CRYSTAL_RADIUS, DIFFUSION, LEAK, SPARK, SPARK_RADIUS, BURST_HZ, BURST_Q, EMERGE_SECONDS };
})();

if (typeof module !== 'undefined') module.exports = Sim;
