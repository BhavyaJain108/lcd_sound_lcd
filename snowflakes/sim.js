'use strict';
// The reaction vessel: particles scattered anywhere, in a field of heat.
//
// Distances are measured in SPACINGS — the typical gap between particles — so
// the vessel is the same whatever the screen size. A particle stays where it
// was born, but it can be born anywhere, and particles may overlap.
//
// The vessel has NO EDGES: it wraps round, left onto right and top onto
// bottom, so a camera can float across it for ever. It can also be given a
// TERRAIN, which makes the surface uneven: some stretches are fertile and
// some are open water where almost nothing starts, and in some regions
// everything — the snowflakes and the gaps between them — runs larger or
// smaller than elsewhere.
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
// state, before the first spark. warm() skips all that: it runs the opening
// and then minutes of reaction in long steps, for a vessel that is already
// well under way when first seen.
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
  const KINDLE_MOST = 6;       // the most ready neighbours a snowflake is taken to have
  const UNHURRIED = 1 / 10;    // a particle looks at what it might do about this often, seconds
  const RECOUNT = 0.4;         // ...and counts its neighbours about this often
  const BUCKET = 1.2;          // neighbours are looked up in cells about this wide, spacings
  // Uneven terrain, as create() makes it unless told otherwise.
  const TERRAIN = {
    patch: 11,          // a fertile patch or a stretch of open water is about this wide
    water: 0.47,        // this share of the surface is open water
    shore: 0.07,        // how gradually fertile ground gives way to it (as a share of the surface, either side)
    rough: 0,           // how ragged the edge of a patch is, 0..1
    region: 19,         // a region where everything runs larger or smaller is about this wide
    scale: [0.75, 2.1], // ...by this much, smallest to largest
    skew: 3,            // how much of the surface sits near the smallest: 1 is an even spread, 3 puts half in the lowest eighth
    lively: 1.5,        // fertile ground gets this many times the bursts an even vessel would
    packed: false,      // start with the fertile ground already packed solid with snowflakes: rock
    hold: 0,            // how far a crystal on fertile ground keeps its members when it is starved, 0..1
    travel: null,       // the fertile ground drifts over the surface: [[vx, vy], [vx, vy], [vx, vy]], spacings a second, for its
                        // broad shape, its finer shape and its ragged edge. They differ, so a patch changes shape as it goes:
                        // it gains ground on some sides and gives it up on others, at different rates
    sprout: 0,          // how readily the rock takes new fertile ground beside it: tries a second, per spacing² of surface
    erode: 0,           // how soon a snowflake left behind on open water goes, whatever its state: chance a second
    border: 0,          // how firmly the fertile ground's edge holds, 0..1: the share of would-be newcomers on open water that never appear
  };
  const BARREN = 0.04;         // open water still catches this much of the energy a fertile patch would
  const PACK_HEAT = 0.35;      // q of heat each snowflake of a packed start brings with it
  const NEIGHBOURHOOD = [24, 14]; // a burst picks its spot from an area this wide and tall, spacings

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

  const wrapI = (i, n) => ((i % n) + n) % n;
  const wrapF = (v, size) => v - Math.floor(v / size) * size;
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // How many times something that happens `mean` times on average happens this time.
  function howMany(rand, mean) {
    const stop = Math.exp(-mean);
    let n = -1, p = 1;
    do { n++; p *= rand(); } while (p > stop && n < 1000);
    return n;
  }

  // Smooth noise over the vessel, 0..1, that wraps round with it.
  function noise(rand, width, height, period) {
    const nx = Math.max(1, Math.round(width / period)), ny = Math.max(1, Math.round(height / period));
    const v = Float32Array.from({ length: nx * ny }, () => rand());
    return (x, y) => {
      const fx = x / width * nx, fy = y / height * ny, xi = Math.floor(fx), yi = Math.floor(fy);
      const ux = smooth(0, 1, fx - xi), uy = smooth(0, 1, fy - yi);
      const x0 = wrapI(xi, nx), x1 = wrapI(xi + 1, nx), y0 = wrapI(yi, ny) * nx, y1 = wrapI(yi + 1, ny) * nx;
      return (v[y0 + x0] * (1 - ux) + v[y0 + x1] * ux) * (1 - uy) + (v[y1 + x0] * (1 - ux) + v[y1 + x1] * ux) * uy;
    };
  }

  // Two layers of noise mixed, then replaced by their rank over the whole
  // vessel: 0 at the lowest spot, 1 at the highest, and evenly spread between,
  // so every vessel gets the same share of high and low ground.
  function ranked(sim, coarse, fine, mix, finest = null, rough = 0, drift = null) {
    // (each layer may have drifted from where it started: see TERRAIN.travel)
    const raw = drift
      ? (x, y) => (1 - mix) * coarse(x - drift[0], y - drift[1]) + mix * fine(x - drift[2], y - drift[3]) + (finest ? rough * finest(x - drift[4], y - drift[5]) : 0)
      : (x, y) => (1 - mix) * coarse(x, y) + mix * fine(x, y) + (finest ? rough * finest(x, y) : 0);
    const all = new Float32Array(sim.gw * sim.gh);
    for (let gy = 0, c = 0; gy < sim.gh; gy++) for (let gx = 0; gx < sim.gw; gx++) all[c++] = raw((gx + 0.5) * CELL, (gy + 0.5) * CELL);
    all.sort();
    return (x, y) => {
      const v = raw(x, y);
      let lo = 0, hi = all.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (all[mid] < v) lo = mid + 1; else hi = mid; }
      return lo / all.length;
    };
  }

  // `terrain`: make the surface uneven (see the top of the file): true, or an
  // object that overrides any of TERRAIN. Without it every spot is as fertile
  // as every other and everything is one scale.
  function create(width, height, seed = 1, terrain = false) {
    const gw = Math.max(3, Math.round(width / CELL)), gh = Math.max(3, Math.round(height / CELL));
    width = gw * CELL; height = gh * CELL;         // a whole number of heat cells, so it wraps cleanly
    const cap = Math.max(8, Math.round(width * height * MAX_CROWD));
    const bw = Math.max(1, Math.floor(width / BUCKET)), bh = Math.max(1, Math.floor(height / BUCKET));
    const rand = mulberry32(seed);
    const sim = {
      width, height, cap, gw, gh, rand,
      fertile: () => 1,                  // 0..1, how readily things start at (x, y)
      lie: () => 1,                      // 0..1, how the ground at (x, y) ranks: fertile ground is what ranks above the water
      scaleAt: () => 1,                  // how large everything runs at (x, y)
      drift: new Float64Array(6),        // how far each layer of the fertile ground has travelled (x, y for each of three)
      richness: 1,                       // the vessel's average fertility
      terrain: terrain ? { ...TERRAIN, ...(terrain === true ? {} : terrain) } : null,
      // every particle is filed under the cell it sits in, to find neighbours quickly
      bw, bh, bsx: width / bw, bsy: height / bh,
      buckets: Array.from({ length: bw * bh }, () => []),
      hits: [], pals: [],
      free: new Int32Array(cap), nfree: 0,   // the unused slots
      high: 0,                               // one past the highest slot ever used; the loops stop here
      scale: new Float32Array(cap).fill(1),  // how large things run where it sits
      ground: new Float32Array(cap).fill(1), // how fertile it is there
      phase: new Float32Array(cap),          // where in the crystals' sweep it sits, in pulses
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
      grows: 0, sheds: 0, births: 0, deaths: 0, kindled: 0, bursts: 0,
    };
    if (sim.terrain) {
      const T = sim.terrain;
      const patches = ranked(sim, noise(rand, width, height, T.patch), noise(rand, width, height, T.patch / 2.3), 0.3,
        T.rough ? noise(rand, width, height, T.patch / 7) : null, T.rough, T.travel ? sim.drift : null);
      const regions = ranked(sim, noise(rand, width, height, T.region), noise(rand, width, height, T.region / 2.1), 0.25);
      sim.lie = patches;
      sim.fertile = (x, y) => smooth(T.water - T.shore, T.water + T.shore, patches(x, y));
      sim.scaleAt = (x, y) => T.scale[0] + (T.scale[1] - T.scale[0]) * regions(x, y) ** T.skew;
      let sum = 0;
      for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) sum += sim.fertile((gx + 0.5) * CELL, (gy + 0.5) * CELL);
      sim.richness = Math.max(0.05, sum / (gw * gh));
    }
    sow(sim);
    return sim;
  }

  // Take everything out of the vessel: every particle, and all the energy.
  function empty(sim) {
    sim.absent.fill(1); sim.trans.fill(null); sim.progress.fill(0); sim.wait.fill(0);
    sim.bank.fill(0); sim.crystal.fill(0);
    for (const list of sim.buckets) list.length = 0;
    for (let i = 0; i < sim.cap; i++) sim.free[i] = sim.cap - 1 - i;   // slot 0 is handed out first
    sim.nfree = sim.cap; sim.high = 0;
    sim.heat.fill(0);
    sim.injected = sim.leaked = sim.lost = 0;
  }

  // A packed start: no opening at all. The fertile ground is already solid
  // with snowflakes of every state, as close together as kindling packs them,
  // crystallised, warm, and with most of their potential to kindle spent —
  // rock, with the reaction running through it. States come in patches: a
  // snowflake usually takes the state of one already beside it.
  function pack(sim) {
    const { rand, width, height } = sim;
    const mix = [[1, 0.52], [2, 0.26], [3, 0.12], [4, 0.05], [5, 0.05]];   // layers a state has, and its share
    const pickState = () => {
      let u = rand(), layers = 5;
      for (const [n, share] of mix) { if ((u -= share) < 0) { layers = n; break; } }
      const of = C.STATES.filter(st => st.layers.length === layers);
      return of[(rand() * of.length) | 0];
    };
    for (let tries = Math.round(width * height * sim.richness * 40); tries > 0 && sim.nfree > 0; tries--) {
      const px = rand() * width, py = rand() * height;
      if (rand() >= sim.fertile(px, py)) continue;
      const gap = KINDLE_PACK * sim.scaleAt(px, py);
      if (clearance(sim, px, py, gap) < gap) continue;
      const beside = gather(sim, px, py, 1.6 * gap);
      const state = beside.length && rand() < 0.75 ? C.STATES[sim.state[beside[(rand() * beside.length) | 0]]] : pickState();
      const i = freeSlot(sim);
      place(sim, i, px, py, state, 1);
      sim.potential[i] = rand() * rand() * 0.6;
      sim.absent[i] = 0; sim.crystal[i] = 1; sim.near[i] = CRYSTAL_NEEDS[1];
      sim.injected += state.E; sim.births++;
      exchange(sim, i, PACK_HEAT); sim.injected += PACK_HEAT;
    }
    sim.emerging = false; sim.bursting = true;
  }

  // Empty the vessel and schedule the first particles, all one low state.
  // (Or, on packed terrain, fill it: see pack.)
  function sow(sim) {
    const { rand, width, height } = sim;
    sim.origin = C.byId[ORIGIN];
    empty(sim);
    if (sim.terrain && sim.terrain.packed) return pack(sim);
    const n = Math.min(sim.cap, Math.round(width * height * START_CROWD * sim.richness));
    for (let k = 0; k < n; k++) {
      // scattered, not gridded: each new spot is the roomiest of a few random
      // tries, and on uneven terrain the tries favour the fertile stretches
      let bx = 0, by = 0, best = -1;
      for (let tries = 0, kept = 0; tries < 80 && kept < 10; tries++) {
        const px = rand() * width, py = rand() * height;
        if (rand() >= sim.fertile(px, py)) continue;
        kept++;
        const room = clearance(sim, px, py, 3) / sim.scaleAt(px, py);
        if (room > best) { best = room; bx = px; by = py; }
      }
      if (best < 0) continue;
      const i = freeSlot(sim);
      place(sim, i, bx, by, sim.origin);
      sim.wait[i] = 0.8 + rand() * EMERGE_SECONDS;
    }
    sim.emerging = true; sim.bursting = false;
  }

  const bucketOf = (sim, x, y) => wrapI(Math.floor(y / sim.bsy), sim.bh) * sim.bw + wrapI(Math.floor(x / sim.bsx), sim.bw);

  // Put a particle in slot i (taken from freeSlot). The caller then starts it
  // appearing, or sets how long it waits.
  function place(sim, i, x, y, state, potential = 1) {
    sim.x[i] = x; sim.y[i] = y;
    sim.buckets[bucketOf(sim, x, y)].push(i);
    sim.potential[i] = sim.born[i] = potential;
    sim.turn[i] = sim.rand() * 6.283;
    sim.gene[i] = 0.7 + sim.rand() * 0.6;
    sim.scale[i] = sim.scaleAt(x, y);
    sim.ground[i] = sim.fertile(x, y);
    // a whole number of waves each way, so the sweep wraps round with the vessel
    sim.phase[i] = Math.round(sim.width * 0.11) * x / sim.width + Math.round(sim.height * 0.11) * y / sim.height;
    sim.size[i] = sim.gene[i] * sim.scale[i] * (SIZE[0] + SIZE[1] * state.layers.length);
    sim.lost += sim.bank[i];               // anything a vanished crystal member still held is gone
    sim.crystal[i] = 0; sim.bank[i] = 0; sim.near[i] = 0;
    sim.state[i] = state.index;
    sim.absent[i] = 1; sim.trans[i] = null; sim.progress[i] = 0; sim.wait[i] = 0;
  }

  const taken = (sim, i) => !sim.absent[i] || sim.trans[i] || sim.wait[i] > 0;

  function freeSlot(sim) {
    if (sim.nfree <= 0) return -1;
    const i = sim.free[--sim.nfree];
    if (i >= sim.high) sim.high = i + 1;
    return i;
  }

  // Slot i's particle is gone: take it out of the neighbour cells and hand the slot back.
  function release(sim, i) {
    const list = sim.buckets[bucketOf(sim, sim.x[i], sim.y[i])], at = list.indexOf(i);
    if (at >= 0) { list[at] = list[list.length - 1]; list.pop(); }
    sim.free[sim.nfree++] = i;
  }

  // Every particle (appearing and vanishing ones too) within `radius` of
  // (px, py), the short way round. Returns `out`, emptied and refilled.
  function gather(sim, px, py, radius, out = sim.hits) {
    const { bw, bh, bsx, bsy, buckets, x, y, width, height } = sim;
    out.length = 0;
    const r2 = radius * radius;
    const x0 = Math.floor((px - radius) / bsx), nx = Math.min(bw, Math.floor((px + radius) / bsx) - x0 + 1);
    const y0 = Math.floor((py - radius) / bsy), ny = Math.min(bh, Math.floor((py + radius) / bsy) - y0 + 1);
    for (let by = 0; by < ny; by++) {
      const row = wrapI(y0 + by, bh) * bw;
      for (let bx = 0; bx < nx; bx++) {
        const list = buckets[row + wrapI(x0 + bx, bw)];
        for (let k = 0; k < list.length; k++) {
          const j = list[k];
          let dx = Math.abs(px - x[j]), dy = Math.abs(py - y[j]);
          if (dx > width / 2) dx = width - dx;
          if (dy > height / 2) dy = height - dy;
          if (dx * dx + dy * dy < r2) out.push(j);
        }
      }
    }
    return out;
  }

  // Distance from (x, y) to the nearest particle, ignoring slots `skip` and
  // `skip2`, looking no further than `limit` (and returning that if all is clear).
  function clearance(sim, x, y, limit, skip = -1, skip2 = -1) {
    const hits = gather(sim, x, y, limit);
    let best = limit * limit;
    for (let k = 0; k < hits.length; k++) {
      const j = hits[k];
      if (j === skip || j === skip2) continue;
      let dx = Math.abs(x - sim.x[j]), dy = Math.abs(y - sim.y[j]);
      if (dx > sim.width / 2) dx = sim.width - dx;
      if (dy > sim.height / 2) dy = sim.height - dy;
      best = Math.min(best, dx * dx + dy * dy);
    }
    return Math.sqrt(best);
  }

  // A particle appears at (x, y), growing from its centre. `fromOutside` says
  // whether the energy it holds is new to the vessel.
  function appear(sim, x, y, state, seconds, fromOutside, potential = 1) {
    x = wrapF(x, sim.width); y = wrapF(y, sim.height);
    if (sim.terrain && sim.terrain.border > 0) {       // off the fertile ground, most never appear: the rock keeps its outline
      const ground = sim.fertile(x, y);
      if (ground < 1 && sim.rand() >= ground + (1 - ground) * (1 - sim.terrain.border)) return -1;
    }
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
    const x0 = Math.floor(cx - 3 * r), x1 = Math.ceil(cx + 3 * r);
    const y0 = Math.floor(cy - 3 * r), y1 = Math.ceil(cy + 3 * r);
    let total = 0;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) total += Math.exp(-((gx - cx) ** 2 + (gy - cy) ** 2) / (r * r));
    if (total <= 0) return;
    for (let gy = y0; gy <= y1; gy++) {
      const row = wrapI(gy, gh) * gw;
      for (let gx = x0; gx <= x1; gx++) heat[row + wrapI(gx, gw)] += amount * Math.exp(-((gx - cx) ** 2 + (gy - cy) ** 2) / (r * r)) / total;
    }
    sim.injected += amount;
  }

  // ---- how a particle touches the heat around it: the block of cells within
  // REACH of the one it sits on

  const BLOCK = (2 * REACH + 1) ** 2;

  // The heat in the block of cells around particle i.
  function heatNear(sim, i) {
    const { gw, gh, heat } = sim;
    const gx = Math.floor(sim.x[i] / CELL), gy = Math.floor(sim.y[i] / CELL);
    let sum = 0;
    for (let dy = -REACH; dy <= REACH; dy++) {
      const row = wrapI(gy + dy, gh) * gw;
      for (let dx = -REACH; dx <= REACH; dx++) sum += heat[row + wrapI(gx + dx, gw)];
    }
    return sum;
  }

  // Temperature for that much heat in a block: heat per spacing², over heat capacity.
  const hotness = near => near / (BLOCK * CELL * CELL) / C.HEAT_CAPACITY;
  const temperature = (sim, i) => hotness(heatNear(sim, i));

  // Move q into (positive) or out of (negative) the block around particle i.
  function exchange(sim, i, q) {
    const { gw, gh, heat } = sim;
    const gx = Math.floor(sim.x[i] / CELL), gy = Math.floor(sim.y[i] / CELL);
    // in: shared evenly. out: drawn from each cell in proportion
    const each = q >= 0 ? q / BLOCK : 0, keep = q >= 0 ? 1 : Math.max(0, 1 + q / heatNear(sim, i));
    for (let dy = -REACH; dy <= REACH; dy++) {
      const row = wrapI(gy + dy, gh) * gw;
      for (let dx = -REACH; dx <= REACH; dx++) {
        const c = row + wrapI(gx + dx, gw);
        heat[c] = heat[c] * keep + each;
      }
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
    const size = sim.scale[i];
    let bx = 0, by = 0, best = -1;
    for (let k = 0; k < 6; k++) {
      const a = rand() * 6.283, d = (THROW[0] + (THROW[1] - THROW[0]) * rand()) * size;
      const px = wrapF(sim.x[i] + Math.cos(a) * d, sim.width), py = wrapF(sim.y[i] + Math.sin(a) * d, sim.height);
      const room = clearance(sim, px, py, 2 * ELBOW_ROOM * size, i);
      if (room > best) { best = room; bx = px; by = py; }
    }
    const lands = best >= ELBOW_ROOM * size && appear(sim, bx, by, child, t.seconds, false, 0.5 * sim.potential[i]) >= 0;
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

  // Particle i and one of its close neighbours may kindle a third snowflake
  // beside them. (Each pair is tried from its lower-numbered member.)
  function kindle(sim, i, dt) {
    const { x, y, width, height, absent, potential, born, scale, rand, pals } = sim;
    potential[i] = Math.min(born[i], potential[i] + KINDLE_RECOVER * dt);
    if (potential[i] < 0.02) return;
    // Looking up neighbours is the slow part, so first ask whether it would
    // kindle even with as many ready neighbours as it could have. Only then
    // look, and settle the rest of the odds on what is really there.
    const eager = KINDLE_HZ * potential[i] * dt, ceiling = 1 - Math.exp(-eager * KINDLE_MOST);
    if (rand() >= ceiling) return;
    gather(sim, x[i], y[i], KINDLE_RADIUS * scale[i], pals);
    let total = 0;
    for (let k = 0; k < pals.length; k++) if (pals[k] > i && !absent[pals[k]]) total += potential[pals[k]];
    if (total <= 0 || rand() >= (1 - Math.exp(-eager * Math.min(total, KINDLE_MOST))) / ceiling) return;
    let pick = rand() * total, j = -1;
    for (let k = 0; k < pals.length && j < 0; k++) {
      if (pals[k] > i && !absent[pals[k]] && (pick -= potential[pals[k]]) <= 0) j = pals[k];
    }
    if (j < 0) return;
    // the two spots that make a tight triangle with the pair; take the roomier
    const size = (scale[i] + scale[j]) / 2, pack = KINDLE_PACK * size, room = KINDLE_ROOM * size;
    let dx = x[j] - x[i], dy = y[j] - y[i];
    if (dx > width / 2) dx -= width; else if (dx < -width / 2) dx += width;
    if (dy > height / 2) dy -= height; else if (dy < -height / 2) dy += height;
    const mx = x[i] + dx / 2, my = y[i] + dy / 2;
    const d = Math.hypot(dx, dy) || 1e-6, out = Math.sqrt(Math.max(0.01 * size * size, pack * pack - d * d / 4));
    let bx = 0, by = 0, best = -1;
    for (let side = -1; side <= 1; side += 2) {
      const px = wrapF(mx - dy / d * out * side, width), py = wrapF(my + dx / d * out * side, height);
      const clear = clearance(sim, px, py, 2 * room, i, j);
      if (clear > best) { best = clear; bx = px; by = py; }
    }
    if (best < room) return;                               // no room: the pair keeps its potential
    const parent = rand() < 0.5 ? i : j, layers = C.STATES[sim.state[parent]].layers;
    const kind = C.byId[layers[(rand() * layers.length) | 0]];   // a single layer one of them carries
    const share = KINDLE_INHERIT * (potential[i] + potential[j]) / 2;
    if (appear(sim, bx, by, kind, C.LAYER_SECONDS * 1.6, true, share) < 0) return;
    potential[i] *= KINDLE_SPENT; potential[j] *= KINDLE_SPENT;
    sim.kindled++;
  }

  // ---- crystals

  // 0..1 through the pulse that sweeps across the vessel, at particle i.
  function pulse(sim, i) {
    const wave = Math.sin(6.283 * (sim.time / PULSE_SECONDS - sim.phase[i]));
    return wave > 0 ? wave * wave * wave * wave : 0;
  }

  // Particle i's part in a crystal. `recount`: count its neighbours afresh.
  function crystallise(sim, i, dt, recount) {
    const { absent, trans, crystal, bank } = sim;
    let want = 0;
    if (!absent[i]) {
      if (recount && sim.terrain && sim.terrain.travel) sim.ground[i] = sim.fertile(sim.x[i], sim.y[i]);   // the ground may have moved on
      if (recount) sim.near[i] = crowd(sim, sim.x[i], sim.y[i], CRYSTAL_RADIUS * sim.scale[i]) - 1;   // not counting itself
      want = Math.min(1, Math.max(0, (sim.near[i] - CRYSTAL_NEEDS[0]) / (CRYSTAL_NEEDS[1] - CRYSTAL_NEEDS[0])));
    }
    if (want !== crystal[i]) crystal[i] += (want - crystal[i]) * (1 - Math.exp(-(want > crystal[i] ? 0.8 : 1.5) * dt));
    if (absent[i] && !trans[i]) crystal[i] = 0;
    if (crystal[i] <= 0.01 && bank[i] <= 0) return;
    // between pulses a member banks heat; on the pulse it gives it back.
    // When the crystal breaks up, whatever is banked spills out.
    const beat = pulse(sim, i);
    if (beat === 0 && crystal[i] > 0.01 && !absent[i]) {
      const near = heatNear(sim, i);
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

  // How many particles sit within `radius` of (px, py).
  function crowd(sim, px, py, radius) {
    const hits = gather(sim, px, py, radius);
    let count = 0;
    for (let k = 0; k < hits.length; k++) if (!sim.absent[hits[k]]) count++;
    return count;
  }

  // ---- one tick

  function step(sim, dt) {
    const { gw, gh, state, trans, progress, absent, rand } = sim, cap = sim.high, hold = sim.terrain ? sim.terrain.hold : 0;
    sim.time += dt; sim.tick++;
    // the fertile ground travels
    const travel = sim.terrain && sim.terrain.travel, erode = sim.terrain ? sim.terrain.erode : 0;
    if (travel) for (let k = 0; k < 3; k++) { sim.drift[2 * k] += travel[k][0] * dt; sim.drift[2 * k + 1] += travel[k][1] * dt; }

    // 1. Transitions under way.
    for (let i = 0; i < cap; i++) {
      const t = trans[i];
      if (!t) continue;
      const dp = Math.min(dt / t.seconds, 1 - progress[i]);
      progress[i] += dp;
      if (t.sign < 0) { if (t.heat) exchange(sim, i, t.heat * dp); sim.lost += t.lost * dp; }
      else if (t.fromOutside) sim.injected += t.to.E * dp;
      if (progress[i] >= 1 - 1e-6) {
        trans[i] = null; progress[i] = 0;
        if (t.to === VOID) { absent[i] = 1; release(sim, i); } else { state[i] = t.to.index; absent[i] = 0; }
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

    // 3. Each particle in turn looks at what it might do. Not every tick:
    //    about ten times a second each, a different share of them every
    //    tick, which is plenty and far less work. What it may do:
    //      - try a transition, or evaporate;
    //      - kindle a third with a neighbour;
    //      - bank heat in its crystal, or pulse it back;
    //      - settle towards the size its layers give it.
    const stride = Math.max(1, Math.round(UNHURRIED / dt)), dts = dt * stride;
    const recountEvery = Math.max(1, Math.round(RECOUNT / dts));
    for (let i = (stride - sim.tick % stride) % stride; i < cap; i += stride) {
      if (!absent[i] && !trans[i]) {
        const here = C.STATES[state[i]];
        const near = heatNear(sim, i), T = hotness(near);
        let total = 0;
        for (let k = 0; k < here.out.length; k++) total += odds(here.out[k], T, near);
        // a single layer evaporates unless it is in a crystal that still has
        // energy (or, on terrain that holds, one on fertile ground).
        // Nothing evaporates before the first spark.
        // one left behind on open water by ground that has travelled on goes, whatever its state
        let fade = erode > 0 && sim.bursting ? erode * Math.max(0, 1 - 2 * sim.ground[i]) : 0;
        if (here.layers.length === 1 && sim.bursting) {
          let fed = Math.min(1, sim.bank[i] / FED[0] + T / FED[1]);
          if (hold > 0 && fed < 1) fed = Math.max(fed, hold * sim.ground[i]);
          fade += EVAPORATE_HZ * (1 - sim.crystal[i] * fed);
        }
        total += fade;
        if (total > 0 && rand() < 1 - Math.exp(-total * dts)) {
          let pick = rand() * total - fade;
          if (pick < 0) evaporate(sim, i);
          else {
            let chosen = null;
            for (let k = 0; k < here.out.length; k++) {
              const r = odds(here.out[k], T, near);
              if (r <= 0) continue;
              chosen = here.out[k];
              if ((pick -= r) <= 0) break;
            }
            if (chosen.sign > 0) grow(sim, i, chosen); else shed(sim, i, chosen);
          }
        }
      }
      if (sim.bursting && !absent[i]) kindle(sim, i, dts);
      crystallise(sim, i, dts, ((i + sim.tick) / stride | 0) % recountEvery === 0);
      const s = trans[i] && trans[i].to !== VOID ? trans[i].to : C.STATES[state[i]];
      const want = sim.gene[i] * sim.scale[i] * (SIZE[0] + SIZE[1] * s.layers.length);
      sim.size[i] += (want - sim.size[i]) * (1 - Math.exp(-2.5 * dts));
    }

    // 5. Random bursts of energy from outside. Each looks over its own
    //    neighbourhood: of a handful of random spots there, the crowded ones
    //    are far likelier to be hit, and are hit harder, so energy gathers in
    //    a few small groups. On uneven terrain open water catches very little.
    //    On empty ground a burst leaves a new low particle behind, which is
    //    how a new group can begin.
    //    (Nearly all of them land on fertile ground, so there are as many as
    //    the fertile ground calls for, times the terrain's `lively`.)
    const bursts = BURST_HZ * sim.width * sim.height * (sim.terrain ? sim.richness * sim.terrain.lively : 1);
    for (let n = sim.bursting ? howMany(rand, bursts * dt) : 0; n > 0; n--) {
      const ox = rand() * sim.width, oy = rand() * sim.height;
      const spanX = Math.min(sim.width, NEIGHBOURHOOD[0]), spanY = Math.min(sim.height, NEIGHBOURHOOD[1]);
      let bx = 0, by = 0, dense = 0, total = 0, most = 0;
      for (let k = 0; k < 14; k++) {
        const px = wrapF(ox + (rand() - 0.5) * spanX, sim.width), py = wrapF(oy + (rand() - 0.5) * spanY, sim.height);
        const here = crowd(sim, px, py, 0.9 * sim.scaleAt(px, py)), ground = sim.fertile(px, py);
        const weight = (1 + BURST_PULL * Math.min(here, BURST_FULL) ** 3) * (BARREN + ground);
        total += weight; most = Math.max(most, ground);
        if (rand() < weight / total) { bx = px; by = py; dense = here; }   // weighted pick, one pass
      }
      if (rand() < BARREN + most) {                  // a neighbourhood of open water mostly goes without
        const q = (BURST_Q[0] + (BURST_Q[1] - BURST_Q[0]) * rand() ** 2) * Math.min(3, 1 + BURST_POWER * dense);
        inject(sim, bx, by, q, BURST_RADIUS);
        sim.lastBurst = { x: bx, y: by, q, dense, at: sim.time }; sim.bursts++;
        const open = OPEN_GROUND * sim.scaleAt(bx, by);
        if (clearance(sim, bx, by, open) >= open) {
          appear(sim, bx, by, C.LOW_STATES[(rand() * C.LOW_STATES.length) | 0], C.LAYER_SECONDS * 1.6, true);
        }
      }
    }

    // 5b. Now and then a low snowflake simply appears on open ground. Alone it
    //     will evaporate; if two happen to land close together they kindle.
    for (let n = sim.bursting ? howMany(rand, APPEAR_HZ * sim.width * sim.height * dt) : 0; n > 0; n--) {
      const ax = rand() * sim.width, ay = rand() * sim.height, open = OPEN_GROUND * sim.scaleAt(ax, ay);
      if (rand() < sim.fertile(ax, ay) && clearance(sim, ax, ay, open) >= open) {
        appear(sim, ax, ay, C.LOW_STATES[(rand() * C.LOW_STATES.length) | 0], C.LAYER_SECONDS * 1.6, true);
      }
    }

    // 5c. Where the fertile ground travels, the rock keeps up with it: on
    //     fertile ground with room, right beside snowflakes that are already
    //     there, a new low one appears. So a rock gains the ground ahead of
    //     it as fast as that arrives, packed as closely as the rest.
    if (sim.bursting && travel && sim.terrain.sprout > 0) {
      for (let n = howMany(rand, sim.terrain.sprout * sim.width * sim.height * dt); n > 0; n--) {
        const x = rand() * sim.width, y = rand() * sim.height;
        if (sim.fertile(x, y) < 0.6) continue;
        const gap = KINDLE_PACK * sim.scaleAt(x, y);
        if (gather(sim, x, y, 2.4 * gap).length === 0 || clearance(sim, x, y, gap) < gap) continue;
        appear(sim, x, y, C.LOW_STATES[(rand() * C.LOW_STATES.length) | 0], C.LAYER_SECONDS * 1.6, true, 0.3 * rand());
      }
    }

    // 6. Heat spreads, round the edges too, and leaks. (A long step spreads in
    //    several passes, so that it stays stable.)
    const spread = DIFFUSION / (CELL * CELL) * dt, passes = Math.max(1, Math.ceil(spread / 0.22)), k = spread / passes;
    const keep = Math.exp(-LEAK * dt / passes);
    let from = sim.heat, to = sim.scratch, total = 0;
    for (let pass = 0; pass < passes; pass++) {
      const still = 1 - 4 * k;
      for (let y = 0; y < gh; y++) {
        const row = y * gw, up = (y === 0 ? gh - 1 : y - 1) * gw - row, down = (y === gh - 1 ? 0 : y + 1) * gw - row;
        // the two cells at the seam, then the run between them
        for (const [c, left, right] of [[row, row + gw - 1, row + 1], [row + gw - 1, row + gw - 2, row]]) {
          const spreadOut = still * from[c] + k * (from[left] + from[right] + from[c + up] + from[c + down]);
          total += spreadOut; to[c] = spreadOut * keep;
        }
        for (let c = row + 1, end = row + gw - 1; c < end; c++) {
          const spreadOut = still * from[c] + k * (from[c - 1] + from[c + 1] + from[c + up] + from[c + down]);
          total += spreadOut; to[c] = spreadOut * keep;
        }
      }
      const swap = from; from = to; to = swap;
    }
    sim.leaked += total * (1 - keep);
    sim.heat = from; sim.scratch = to;
  }

  // The opening: a spark on each of a scatter of fertile spots, and the bursts begin.
  function ignite(sim) {
    for (let k = Math.round(sim.width * sim.height / 120); k > 0; k--) {
      const x = sim.rand() * sim.width, y = sim.rand() * sim.height;
      if (sim.rand() < sim.fertile(x, y)) inject(sim, x, y, SPARK * 0.5);
    }
    sim.bursting = true;
  }

  // Skip ahead: the opening if it has not happened yet, then `seconds` of
  // reaction, in long steps. Coarser than watching it, and far quicker; what
  // comes out is a vessel that has been reacting for that long.
  function warm(sim, seconds, dt = 0.2) {
    while (sim.emerging) step(sim, dt);
    if (!sim.bursting) ignite(sim);
    for (let t = 0; t < seconds; t += dt) step(sim, dt);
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

  return { create, sow, empty, inject, TERRAIN, ignite, warm, appear, step, temperature, totalEnergy, stored, census, population, pulse, crowd, gather, VOID,
           CELL, CRYSTAL_RADIUS, DIFFUSION, LEAK, SPARK, SPARK_RADIUS, BURST_HZ, BURST_Q, EMERGE_SECONDS };
})();

if (typeof module !== 'undefined') module.exports = Sim;
