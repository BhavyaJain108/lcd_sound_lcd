'use strict';
// ARCS (key A, or the list of features).
//
// When a patch of rock gets very hot, a discharge jumps from it across the
// open water to rock on the far side, and takes heat with it.
//
//   step()  watches where bursts of energy land (sim.lastBurst). If the rock
//           there is hot enough, and the surface has rested since the last
//           arc, it looks along a dozen rays for a way out over the water
//           that comes ashore on rock with snowflakes on it. If there is one,
//           about half the heat in the patch is drawn out, an arc sets off,
//           and a moment later (when it has got there) that heat is poured in
//           at the far end, so the far rock reacts.
//   draw()  the arc itself, in the 'over' stage: a jagged path with a few
//           forks, made of pale grains scattered along it and never a solid
//           line. It runs out from the source, flickers, and is gone in
//           about half a second.
//
// Energy: the heat is taken out with Sim.inject of a negative amount, cell by
// cell and never more than a cell holds, and put back with Sim.inject of the
// same total. Both go through the vessel's own accounts, so its books still
// balance; an arc moves heat, it does not make any.
//
// Nothing here looks at every snowflake or every heat cell: a step reads the
// nine cells under the latest burst, and only when an arc is due does it walk
// the rays (a few hundred terrain lookups).
//
// Tunables:
//   HOT           how hot the patch must be (temperature; about one burst in ten that lands on rock leaves it this hot)
//   REST          seconds the whole surface rests between arcs, shortest and longest
//   INLAND        how far from the water the hot patch may be, spacings
//   GAP           the stretch of open water an arc will cross, spacings: at least, at most
//   TAKES         the share of the patch's heat that goes with the arc
//   LANDS         how wide it lands at the far end, spacings (narrow: it should set something off)
//   STRIKES       seconds the arc takes to get across
//   LASTS         seconds until nothing of it is left
//   CORE, FRINGE  half-width of the channel and of its paler fringe, spacings, zoomed right out
//   STEP          how far apart grains are laid along the path, spacings
//   KINK, JAG     how often the path turns a corner, spacings, and how far it strays sideways
//   FORKS         how many side branches, fewest and most
//   WHITE, TINT   the channel's colour, and its fringe's and forks' (a pastel of the corona's yellow,
//                 which shows against the green water and the purple rock alike)
//   CLEAR         the share of the crossing that must be free of snowflakes (rock spreads out over the water)

(() => {
  const HOT = 10;
  const REST = [3.5, 9];
  const INLAND = 4;
  const GAP = [3, 20];
  const TAKES = 0.5;
  const LANDS = 0.6;
  const STRIKES = 0.09;
  const LASTS = 0.55;
  const CORE = 0.4, FRINGE = 1.0;
  const STEP = 0.2;
  const KINK = 1.0, JAG = 0.75;
  const FORKS = [2, 4];
  const WHITE = [1, 1, 0.96], TINT = [0.99, 0.96, 0.52];
  // the fringe and forks take the Palette's `spark` colour
  const tint = () => Palette.colours.spark.forEach((c, k) => { TINT[k] = c / 255; });
  tint(); Palette.on(tint);

  const CLEAR = 0.75;

  const RAYS = 12;            // ways out it tries
  const MANY = 4;             // arcs that can be in flight at once
  const TAU = 6.2831853;

  // The arcs in flight: made once, used again and again.
  const arcs = [];
  for (let k = 0; k < MANY; k++) arcs.push({ live: false, landed: false, at: 0, sx: 0, sy: 0, tx: 0, ty: 0, len: 0, q: 0, seed: 1 });
  const kinks = new Float32Array(64);    // sideways offsets at the corners of the path being drawn
  const found = [0, 0];                  // where a search came ashore

  // A small repeatable source of numbers, so an arc keeps its shape from frame to frame.
  let state = 1;
  const seedWith = seed => { state = seed | 1; };
  const rnd = () => { state = (Math.imul(state, 1664525) + 1013904223) | 0; return (state >>> 0) / 4294967296; };

  const wrap = (v, size) => v - Math.floor(v / size) * size;
  const wrapCell = (i, n) => ((i % n) + n) % n;

  // Temperature of the nine heat cells around (x, y).
  function warmth(sim, x, y) {
    const gx = Math.floor(x / Sim.CELL), gy = Math.floor(y / Sim.CELL);
    let sum = 0;
    for (let dy = -1; dy <= 1; dy++) {
      const row = wrapCell(gy + dy, sim.gh) * sim.gw;
      for (let dx = -1; dx <= 1; dx++) sum += sim.heat[row + wrapCell(gx + dx, sim.gw)];
    }
    return sum / (9 * Sim.CELL * Sim.CELL) / Chem.HEAT_CAPACITY;
  }

  // Draw up to `want` of heat out of one cell, through the vessel's own
  // accounts. Sim.inject spreads what it is given over a small bell of cells;
  // given a negative amount it takes in the same proportions, so first work
  // out the most that can go without any cell being left below nothing.
  const NARROW = 0.25;        // spacings: nearly all of it comes from the one cell
  function drawOut(sim, gx, gy, want) {
    const r = NARROW / Sim.CELL, span = Math.ceil(3 * r);
    let total = 0;
    for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) total += Math.exp(-(dx * dx + dy * dy) / (r * r));
    let most = want;
    for (let dy = -span; dy <= span; dy++) {
      const row = wrapCell(gy + dy, sim.gh) * sim.gw;
      for (let dx = -span; dx <= span; dx++) {
        const share = Math.exp(-(dx * dx + dy * dy) / (r * r)) / total;
        most = Math.min(most, 0.95 * sim.heat[row + wrapCell(gx + dx, sim.gw)] / share);
      }
    }
    if (!(most > 0.01)) return 0;
    Sim.inject(sim, (gx + 0.5) * Sim.CELL, (gy + 0.5) * Sim.CELL, -most, NARROW);
    return most;
  }

  // Look for a way out from (sx, sy): along a ray, water within INLAND, then
  // open water for at least GAP[0] and at most GAP[1], then rock with
  // snowflakes on it. Of the rays that find one, any may be taken. Leaves
  // the far end in `found` (not wrapped: it is that far from the source, the
  // short way) and returns how far it is, or 0.
  function wayOut(sim, sx, sy) {
    const first = Math.random() * TAU;
    let ways = 0, far = 0;
    for (let k = 0; k < RAYS; k++) {
      const a = first + (k + 0.6 * (Math.random() - 0.5)) * TAU / RAYS, ux = Math.cos(a), uy = Math.sin(a);
      let d = 1, shore = 0;
      for (; d <= INLAND; d++) if (sim.fertile(sx + ux * d, sy + uy * d) < 0.1) { shore = d; break; }
      if (!shore) continue;
      let land = 0, grown = 0;          // grown: steps of the crossing that snowflakes have spread onto
      for (d = shore + 1; d <= shore + GAP[1]; d++) {
        const x = sx + ux * d, y = sy + uy * d;
        if (sim.fertile(x, y) > 0.9) { land = d; break; }
        if (Sim.crowd(sim, wrap(x, sim.width), wrap(y, sim.height), 0.9) > 1) grown++;
      }
      if (!land || land - shore < GAP[0] || grown > (1 - CLEAR) * (land - shore)) continue;
      const reach = land + 1.2, tx = sx + ux * reach, ty = sy + uy * reach;
      if (Sim.crowd(sim, wrap(tx, sim.width), wrap(ty, sim.height), 1.5) < 3) continue;
      if (Math.random() * ++ways < 1) { found[0] = tx; found[1] = ty; far = reach; }   // each way found is as likely as any other
    }
    return far;
  }

  // Set an arc off from (sx, sy) to (tx, ty) carrying q. (tx, ty) is where it
  // is the short way from the source, so it may lie beyond the vessel's edge.
  function setOff(sim, sx, sy, tx, ty, q) {
    let arc = arcs[0];
    for (let k = 0; k < MANY; k++) { const other = arcs[k]; if (!other.live) { arc = other; break; } if (other.at < arc.at) arc = other; }
    if (arc.live && !arc.landed) Sim.inject(sim, arc.tx, arc.ty, arc.q, LANDS);     // never drop what one was carrying
    arc.live = true; arc.landed = false; arc.at = sim.time;
    arc.sx = sx; arc.sy = sy; arc.tx = tx; arc.ty = ty; arc.len = Math.hypot(tx - sx, ty - sy); arc.q = q;
    arc.seed = (Math.random() * 0x7fffffff) | 1;
    return arc;
  }

  // A zig-zag from (x0, y0) for `len` along (ux, uy): grains laid every STEP,
  // as far as `shown` (0..1) of the way. `share` is how many of each grain's
  // pixels light, falling away towards the tip by `taper`. `flick` re-rolls
  // the small sideways jitter. Leaves the corners in `kinks`.
  function zigzag(g, sim, x0, y0, ux, uy, len, shown, half, fringe, share, taper, jag, flick, colour) {
    const corners = Math.min(60, Math.max(2, Math.round(len / KINK)));
    kinks[0] = 0;
    for (let j = 1; j < corners; j++) kinks[j] = (rnd() - 0.5) * 2 * jag * Math.min(1, 1.6 * Math.sin(Math.PI * j / corners));
    kinks[corners] = 0;
    const count = Math.max(2, Math.ceil(len / STEP));
    let jitter = flick | 1;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      if (t > shown) break;
      const at = t * corners, j = Math.min(corners - 1, Math.floor(at));
      jitter = (Math.imul(jitter, 1664525) + 1013904223) | 0;
      const off = kinks[j] + (kinks[j + 1] - kinks[j]) * (at - j) + ((jitter >>> 8) / 16777216 - 0.5) * 0.3;
      const x = wrap(x0 + ux * t * len - uy * off, sim.width), y = wrap(y0 + uy * t * len + ux * off, sim.height);
      const here = share * (1 - taper * t);
      if (here <= 0.02) continue;
      if (fringe > 0 && i % 3 === 0) g.add(x, y, fringe, 0, TINT[0], TINT[1], TINT[2], 0.4 * here);
      g.add(x, y, half, 0, colour[0], colour[1], colour[2], here);
    }
    return corners;
  }

  // One arc, `age` seconds old, as grains.
  function trace(g, arc, age, ctx) {
    const sim = ctx.sim, thin = Math.pow(ctx.zoom, -0.4);      // zoomed in, it stays a thin thing
    const ux = (arc.tx - arc.sx) / arc.len, uy = (arc.ty - arc.sy) / arc.len;
    const shown = Math.min(1, age / STRIKES);
    // brightest as it lands, then dying away, with one faint second stroke
    const after = Math.max(0, (age - STRIKES) / (LASTS - STRIKES));
    const again = Math.max(0, 1 - Math.abs(age - 0.27) / 0.05);
    const bright = age < STRIKES ? 0.75 : Math.min(1, Math.pow(1 - after, 1.6) + 0.35 * again * (1 - after));
    const tick = Math.floor(ctx.seconds * 16);                 // the flicker's beat
    seedWith(arc.seed ^ Math.imul(tick, 40503));
    const flicker = 0.62 + 0.38 * rnd();
    const share = Math.min(1, 0.95 * bright * flicker);
    if (share <= 0.02) return;

    // a soft pale bloom where it leaves, and where it has landed
    g.add(wrap(arc.sx, sim.width), wrap(arc.sy, sim.height), 1.3 * thin, 0, TINT[0], TINT[1], TINT[2], 0.36 * share);
    if (age >= STRIKES) g.add(wrap(arc.tx, sim.width), wrap(arc.ty, sim.height), 1.7 * thin, 0, WHITE[0], WHITE[1], WHITE[2], 0.5 * share);

    // the channel (its shape is the arc's own; only the fine jitter changes with the flicker)
    seedWith(arc.seed);
    const jag = Math.min(JAG, 0.12 * arc.len);
    const corners = zigzag(g, sim, arc.sx, arc.sy, ux, uy, arc.len, shown, CORE * thin, FRINGE * thin, share, 0, jag, arc.seed ^ tick, WHITE);

    // the forks: each leaves the channel at a corner, at an angle, and tapers
    // to nothing. They show as the arc passes their root and die sooner.
    const forksLeft = age < STRIKES ? 1 : Math.max(0, 1 - (age - STRIKES) / 0.22);
    if (forksLeft <= 0) return;
    seedWith(arc.seed + 77);
    const forks = FORKS[0] + Math.floor(rnd() * (FORKS[1] - FORKS[0] + 1));
    for (let f = 0; f < forks; f++) {
      const corner = 1 + Math.floor(rnd() * Math.max(1, corners - 2)), where = corner / corners;
      const side = rnd() < 0.5 ? -1 : 1, lean = side * (0.4 + 0.55 * rnd());
      const length = Math.min(7, Math.max(2, arc.len * (0.18 + 0.25 * rnd()))), forkSeed = (state ^ 0x5bd1e995) | 1;
      // (the same draws every frame, whether or not this fork is showing yet)
      if (where > shown) continue;
      // the channel's corners were just laid by zigzag(), but the forks below
      // overwrite `kinks`, so work this root out again from the arc's seed
      const keep = state;
      seedWith(arc.seed);
      let off = 0;
      for (let j = 1; j < corners; j++) { const k = (rnd() - 0.5) * 2 * jag * Math.min(1, 1.6 * Math.sin(Math.PI * j / corners)); if (j === corner) off = k; }
      state = keep;
      const rx = arc.sx + ux * where * arc.len - uy * off, ry = arc.sy + uy * where * arc.len + ux * off;
      const c = Math.cos(lean), s = Math.sin(lean), fx = ux * c - uy * s, fy = ux * s + uy * c;
      const grown = Math.min(1, (age - where * STRIKES) / 0.05);
      seedWith(forkSeed);
      zigzag(g, sim, rx, ry, fx, fy, length, grown, 0.75 * CORE * thin, 0, 0.95 * share * forksLeft, 0.7, 0.4, forkSeed ^ tick, TINT);
      state = keep;
    }
  }

  World.add({
    id: 'arcs', name: 'Arcs between hot rock', stage: 'over', order: 60, on: true, key: 'a',
    count: 0,                 // arcs set off so far (handy from the console)

    init(ctx) { this.grains = ctx.kit.grains(); },

    bind(sim) {
      for (let k = 0; k < MANY; k++) arcs[k].live = false;
      this.seen = null;
      this.next = sim.time + 1.5;
    },

    // From the console, or a test: set one off by hand. Takes its heat from (sx, sy) like any other.
    strike(sim, sx, sy, tx, ty) {
      const q = this.take(sim, sx, sy);
      this.count++;
      return setOff(sim, sx, sy, tx, ty, q);
    },

    // Draw the arc's share of the heat out of the nine cells round (x, y).
    take(sim, x, y) {
      const gx = Math.floor(x / Sim.CELL), gy = Math.floor(y / Sim.CELL);
      let q = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = wrapCell(gx + dx, sim.gw), cy = wrapCell(gy + dy, sim.gh);
          q += drawOut(sim, cx, cy, TAKES * sim.heat[cy * sim.gw + cx]);
        }
      }
      return q;
    },

    step(sim) {
      // arcs in flight: hand over what they carry as they land, and finish
      for (let k = 0; k < MANY; k++) {
        const arc = arcs[k];
        if (!arc.live) continue;
        const age = sim.time - arc.at;
        if (!arc.landed && age >= STRIKES) { Sim.inject(sim, arc.tx, arc.ty, arc.q, LANDS); arc.landed = true; }
        if (age > LASTS || age < 0) arc.live = false;
      }
      // a new one?
      const burst = sim.lastBurst;
      if (burst === this.seen) return;
      this.seen = burst;
      if (!burst || sim.time < this.next || burst.dense < 3) return;
      if (warmth(sim, burst.x, burst.y) < HOT) return;
      if (!wayOut(sim, burst.x, burst.y)) return;
      const q = this.take(sim, burst.x, burst.y);
      setOff(sim, burst.x, burst.y, found[0], found[1], q);
      this.count++;
      this.next = sim.time + REST[0] + Math.random() * (REST[1] - REST[0]);
    },

    draw(ctx) {
      const g = this.grains, now = ctx.sim.time;
      let any = false;
      g.clear();
      for (let k = 0; k < MANY; k++) {
        const arc = arcs[k];
        if (!arc.live) continue;
        const age = now - arc.at;
        if (age < 0 || age > LASTS) continue;
        trace(g, arc, age, ctx);
        any = true;
      }
      if (!any) return;
      ctx.kit.blend('replace');
      g.draw(ctx);
    },
  });
})();
