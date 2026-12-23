'use strict';
// CURRENTS (key W, or the list of features): slow flows in the open water.
//
// The flow is a smooth field over the whole surface. It wraps round with the
// vessel, it stops at the rock and runs along the shore instead of into it,
// and it changes over minutes: eddies drift, turn over and reverse.
//
//   What you see   Streaks: many faint, thin runs of grain, some a little
//                  paler than the water's green and some a little deeper,
//                  each carried along by the flow with a short tail behind
//                  it. They lie on the surface, under the snowflakes and
//                  their shadows, and never over the rock.
//   What it does   It carries heat. A share of the heat in each water cell
//                  is handed to the cell downstream, so warmth that spills
//                  off a rock (or that you click into the water) drifts
//                  along the current rather than just spreading.
//
// How the flow is made. A stream function is kept on a coarse grid (one node
// every GRID spacings): a handful of slow waves, each a whole number of
// wavelengths across the vessel so it wraps, each with its phase drifting on
// its own slow clock. It is multiplied by a mask that is 1 in open water and
// falls to 0 at the rock (from sim.lie). The flow is that product turned a
// quarter-turn (its curl), which makes it free of sources and sinks, zero in
// the rock, and parallel to the shore where the mask falls away. A few rows
// of the grid are brought up to date every step, so the whole field is
// refreshed about once a second for almost nothing.
//
// How the heat is moved. Every step a band of HEAT_ROWS rows of the heat grid
// is visited (the band moves on each step, so every cell is visited once per
// sweep; nothing scans the whole grid). A warm water cell gives a fraction of
// its heat to its neighbour downstream across, and a fraction to its
// neighbour downstream up or down: what leaves one cell is exactly what is
// added to the other, so the vessel's energy books are untouched. This writes
// sim.heat directly, which is the one thing here that does not go through
// Sim's own functions: Sim has no call that moves heat without counting it
// as new.
//
// Tunables:
//   SPEED        typical pace of the flow, spacings a second
//   TOP_SPEED    and the most it is allowed anywhere
//   EDDY         the sizes of eddy it is made of, smallest to largest, spacings
//   TURNOVER     how long one of its waves takes to drift through a cycle, seconds, quickest to slowest
//   SHORE        how far out from the rock the flow is turned along it (as a share of the ground's rank, see sim.lie)
//   STREAKS      streaks per spacing² of open water
//   TAIL         a streak is as long as the flow travels in this many seconds...
//   LENGTH       ...but no shorter or longer than this, spacings
//   WIDTH        half a streak's width, spacings; MIN_WIDTH_PX: and never thinner than this, device px
//   LIFE         a streak fades in and out over this many seconds, shortest to longest
//   FAINT        the most of a streak's pixels that become grains (lower: fainter)
//   PALER, DEEPER  how far the two kinds of grain are from the water's green
//   CARRY        the share of the flow's pace that heat is carried at
//   HEAT_ROWS    rows of the heat grid visited per step

(() => {
  const SPEED = 0.7;
  const TOP_SPEED = 1.8;
  const EDDY = [26, 80];
  const TURNOVER = [170, 420];
  const SHORE = 0.08;
  const STREAKS = 0.17;
  const TAIL = 4.5;
  const LENGTH = [1, 5];
  const WIDTH = 0.14;
  const MIN_WIDTH_PX = 1.5;
  const LIFE = [7, 16];
  const FAINT = 0.62;
  const PALER = 0.85;         // towards white
  const DEEPER = 0.76;        // times the green
  const CARRY = 0.6;
  const HEAT_ROWS = 16;
  const GRID = 2;             // spacings between nodes of the flow's grid
  const FLOW_ROWS = 2;        // rows of that grid brought up to date per step
  const WAVES = 7;

  // the flow's grid: nx by ny nodes, node (i, j) at (i * gx, j * gy), wrapping
  let nx = 0, ny = 0, gx = 1, gy = 1;
  let mask = null, stream = null, u = null, v = null;      // per node: open water 0..1; the stream function; the flow, spacings a second
  let waves = null;                                        // WAVES x [kx, ky, height, phase, drift]
  let sinX = null, cosX = null;                            // per column and wave: sin and cos of the wave's phase across, which never changes
  const sinY = new Float32Array(WAVES), cosY = new Float32Array(WAVES);
  let flowRow = 0, heatRow = 0;
  let along = null, below = null, held = null;             // heat on its way: within the row being visited, to the row after it, and from the row before
  // the streaks: x, y, age, life, tone (0 deeper, 1 paler)
  let count = 0, tracer = null, data = null, set = null;
  let seed = 1;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Bring rows j0 .. j0 + rows - 1 of the grid up to date: the stream
  // function, then the flow it gives on the rows that now have fresh
  // neighbours (the flow is the stream function's slope, turned a quarter-turn).
  function refresh(j0, rows, time) {
    for (let r = 0; r < rows; r++) {
      const j = (j0 + r) % ny, y = j * gy, row = j * nx;
      // sin(across + down) = sin(across) cos(down) + cos(across) sin(down): only the `down` half needs working out
      for (let w = 0; w < WAVES; w++) {
        const down = waves[w * 5 + 1] * y + waves[w * 5 + 3] + waves[w * 5 + 4] * time;
        sinY[w] = waves[w * 5 + 2] * Math.sin(down); cosY[w] = waves[w * 5 + 2] * Math.cos(down);
      }
      for (let i = 0; i < nx; i++) {
        let sum = 0;
        for (let w = 0, q = i * WAVES; w < WAVES; w++, q++) sum += sinX[q] * cosY[w] + cosX[q] * sinY[w];
        stream[row + i] = sum * mask[row + i];
      }
    }
    for (let r = -1; r < rows - 1; r++) {
      const j = ((j0 + r) % ny + ny) % ny, up = (j + ny - 1) % ny * nx, down = (j + 1) % ny * nx, row = j * nx;
      for (let i = 0; i < nx; i++) {
        const left = (i + nx - 1) % nx, right = (i + 1) % nx;
        let fu = (stream[down + i] - stream[up + i]) / (2 * gy), fv = -(stream[row + right] - stream[row + left]) / (2 * gx);
        // none in the rock itself, and never faster than TOP_SPEED
        const pace = Math.sqrt(fu * fu + fv * fv), keep = Math.min(1, mask[row + i] * 3) * (pace > TOP_SPEED ? TOP_SPEED / pace : 1);
        u[row + i] = fu * keep; v[row + i] = fv * keep;
      }
    }
  }

  // Put streak k somewhere in open water, about to fade in.
  function spawn(k, age) {
    const t = k * 5;
    for (let tries = 0; tries < 12; tries++) {
      const i = (rand() * nx) | 0, j = (rand() * ny) | 0;
      if (mask[j * nx + i] < 0.75 && tries < 11) continue;
      tracer[t] = (i + rand() - 0.5) * gx; tracer[t + 1] = (j + rand() - 0.5) * gy;
      break;
    }
    tracer[t + 3] = LIFE[0] + (LIFE[1] - LIFE[0]) * rand();
    tracer[t + 2] = age * tracer[t + 3];
    tracer[t + 4] = rand() < 0.5 ? 0 : 1;
  }

  World.add({
    id: 'currents', name: 'Currents in the water', stage: 'ground', order: 70, key: 'w',

    init(ctx) {
      const kit = ctx.kit;
      // A streak: long and thin along the quad's own x, which points downstream.
      // Full at its head, thinning away to nothing along its tail, and only
      // ever a share of its pixels. vData: half its length (spacings); the
      // share of its pixels that are grains; its tone, 0 deeper .. 1 paler.
      set = kit.quads(`${kit.GLSL.HEAD}
        uniform float uUnitPx;
        uniform vec3 uWater;          // the water's colour
        ${kit.GLSL.QUAD_IN}
        out vec4 colour;
        ${kit.GLSL.PCG}
        ${kit.GLSL.GRAIN}
        void main() {
          float halfWidth = max(${MIN_WIDTH_PX.toFixed(2)}, ${WIDTH.toFixed(4)} * uUnitPx);
          float across = abs(vLocal.y) * vData.x * uUnitPx / halfWidth;
          if (across >= 1.0) discard;
          float along = vLocal.x * 0.5 + 0.5;                    // 0 at the end of its tail, 1 at its head
          float shape = (1.0 - across * across) * smoothstep(0.0, 0.8, along) * (1.0 - smoothstep(0.88, 1.0, along));
          if (grain(41u, 4u) >= shape * vData.y) discard;
          colour = vec4(mix(uWater * ${DEEPER.toFixed(3)}, mix(uWater, vec3(1.0), ${PALER.toFixed(3)}), vData.z), 1.0);
        }`, true);
    },

    // A new vessel, or the same one started again: lay the grid over it, find
    // the open water, pick the waves, and scatter the streaks.
    bind(sim) {
      seed = (Math.round(sim.width * 7919 + sim.height * 104729) ^ 0x9e3779b9) | 0;
      nx = Math.max(2, Math.round(sim.width / GRID)); ny = Math.max(2, Math.round(sim.height / GRID));
      gx = sim.width / nx; gy = sim.height / ny;
      if (!mask || mask.length !== nx * ny) {
        mask = new Float32Array(nx * ny); stream = new Float32Array(nx * ny);
        u = new Float32Array(nx * ny); v = new Float32Array(nx * ny);
      }
      // open water: 1 well away from the rock, falling to 0 as the ground's rank rises to the rock's
      const shore = sim.terrain ? sim.terrain.water : 2;
      let water = 0;
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const m = 1 - smooth(shore - SHORE, shore + 0.01, sim.lie(i * gx, j * gy));
          mask[j * nx + i] = m; water += m;
        }
      }
      // the waves: each a whole number of wavelengths across the vessel either
      // way, of a size within EDDY, as tall as it is long (so each pushes the
      // water about as fast), with its own slow clock
      waves = new Float32Array(WAVES * 5);
      const height = SPEED / Math.sqrt(WAVES / 2);
      for (let w = 0, tries = 0; w < WAVES && tries < 4000; tries++) {
        const kx = Math.round((rand() * 2 - 1) * sim.width / EDDY[0]), ky = Math.round((rand() * 2 - 1) * sim.height / EDDY[0]);
        const size = 1 / Math.hypot(kx / sim.width, ky / sim.height);
        if (!(size >= EDDY[0] && size <= EDDY[1]) && tries < 3990) continue;
        const q = w++ * 5, turnover = TURNOVER[0] + (TURNOVER[1] - TURNOVER[0]) * rand();
        waves[q] = 6.2832 * kx / sim.width; waves[q + 1] = 6.2832 * ky / sim.height;
        waves[q + 2] = height * Math.min(size, EDDY[1]) / 6.2832;
        waves[q + 3] = rand() * 6.2832;
        waves[q + 4] = (rand() < 0.5 ? -1 : 1) * 6.2832 / turnover;
      }
      if (!sinX || sinX.length !== nx * WAVES) { sinX = new Float32Array(nx * WAVES); cosX = new Float32Array(nx * WAVES); }
      for (let i = 0; i < nx; i++) for (let w = 0; w < WAVES; w++) { sinX[i * WAVES + w] = Math.sin(waves[w * 5] * i * gx); cosX[i * WAVES + w] = Math.cos(waves[w * 5] * i * gx); }
      refresh(0, ny, sim.time); refresh(0, 2, sim.time);     // every row, then the first two again now that their neighbours exist
      flowRow = 0; heatRow = 0;
      if (!along || along.length !== sim.gw) { along = new Float32Array(sim.gw); below = new Float32Array(sim.gw); held = new Float32Array(sim.gw); }
      count = Math.round(water * gx * gy * STREAKS);
      if (!tracer || tracer.length < count * 5) {
        tracer = new Float32Array(count * 5);
        data = new Float32Array(count * 10);
      }
      for (let k = 0; k < count; k++) spawn(k, rand());
      if (set) set.count = 0;
    },

    // The flow at (x, y), into `out` (bilinear between the grid's nodes).
    at(x, y, out) {
      const fx = x / gx, fy = y / gy, i0 = Math.floor(fx), j0 = Math.floor(fy), tx = fx - i0, ty = fy - j0;
      const i = ((i0 % nx) + nx) % nx, j = ((j0 % ny) + ny) % ny, i1 = (i + 1) % nx, j1 = (j + 1) % ny;
      const a = j * nx + i, b = j * nx + i1, c = j1 * nx + i, d = j1 * nx + i1;
      out[0] = (u[a] * (1 - tx) + u[b] * tx) * (1 - ty) + (u[c] * (1 - tx) + u[d] * tx) * ty;
      out[1] = (v[a] * (1 - tx) + v[b] * tx) * (1 - ty) + (v[c] * (1 - tx) + v[d] * tx) * ty;
      out[2] = (mask[a] * (1 - tx) + mask[b] * tx) * (1 - ty) + (mask[c] * (1 - tx) + mask[d] * tx) * ty;
      return out;
    },
    flow: new Float32Array(3),

    // Each frame: carry every streak along, and write out where it now lies.
    frame(dt, ctx) {
      const sim = ctx.sim, flow = this.flow;
      // only the streaks on screen (or just off it) are written out for drawing
      const halfW = ctx.view[0] / 2 + LENGTH[1], halfH = ctx.view[1] / 2 + LENGTH[1];
      const midX = ctx.origin[0] + ctx.view[0] / 2, midY = ctx.origin[1] + ctx.view[1] / 2;
      let n = 0;
      for (let k = 0; k < count; k++) {
        const t = k * 5;
        this.at(tracer[t], tracer[t + 1], flow);
        tracer[t] += flow[0] * dt; tracer[t + 1] += flow[1] * dt; tracer[t + 2] += dt;
        // wrap round the vessel
        if (tracer[t] < 0) tracer[t] += sim.width; else if (tracer[t] >= sim.width) tracer[t] -= sim.width;
        if (tracer[t + 1] < 0) tracer[t + 1] += sim.height; else if (tracer[t + 1] >= sim.height) tracer[t + 1] -= sim.height;
        if (tracer[t + 2] >= tracer[t + 3] || flow[2] < 0.04) { spawn(k, 0); continue; }   // faded out, or run aground
        const pace = Math.sqrt(flow[0] * flow[0] + flow[1] * flow[1]);
        if (pace < 0.03) continue;                               // still water shows nothing
        let dx = tracer[t] - midX, dy = tracer[t + 1] - midY;    // from the middle of the screen, the short way round the vessel
        dx -= Math.round(dx / sim.width) * sim.width; dy -= Math.round(dy / sim.height) * sim.height;
        if (dx > halfW || dx < -halfW || dy > halfH || dy < -halfH) continue;
        const half = Math.min(LENGTH[1], Math.max(LENGTH[0], pace * TAIL)) / 2;
        const life = tracer[t + 2] / tracer[t + 3], q = n++ * 10;
        // its middle sits half a length behind where it has got to
        data[q] = tracer[t] - flow[0] / pace * half; data[q + 1] = tracer[t + 1] - flow[1] / pace * half;
        data[q + 2] = flow[0] / pace; data[q + 3] = flow[1] / pace;
        data[q + 4] = half; data[q + 5] = 0;
        data[q + 6] = half;
        // in and out gently, fainter in slow water and close to the rock
        // (a deeper streak shows more readily against the water than a paler one, so it gets fewer grains)
        data[q + 7] = FAINT * (tracer[t + 4] ? 1 : 0.6) * Math.sin(3.1416 * life) * Math.min(1, pace / (0.5 * SPEED)) * Math.min(1, flow[2] * 1.6);
        data[q + 8] = tracer[t + 4]; data[q + 9] = 0;
      }
      set.fill(data, n);
      this.shown = n;
    },

    // Each step: bring a few rows of the flow up to date, and move a band of
    // the heat grid's warmth downstream.
    step(sim, dt) {
      refresh(flowRow, FLOW_ROWS, sim.time);
      flowRow = (flowRow + FLOW_ROWS) % ny;

      const heat = sim.heat, gw = sim.gw, gh = sim.gh, cell = Sim.CELL;
      const rows = Math.min(HEAT_ROWS, gh), since = dt * gh / rows;       // seconds since a row was last visited
      const share = CARRY * since / cell;
      // What a cell hands on is not added to its neighbour until that neighbour
      // has had its own turn, so no heat is carried twice in one visit
      // (otherwise flows to the right and downwards, the way the rows are
      // read, would run faster than flows the other way).
      held.fill(0);
      for (let r = 0; r < rows; r++) {
        const y = (heatRow + r) % gh, row = y * gw, above = (y + gh - 1) % gh * gw;
        const node = Math.min(ny - 1, Math.floor((y + 0.5) * cell / gy)) * nx;
        along.fill(0); below.fill(0);
        for (let x = 0; x < gw; x++) {
          const h = heat[row + x];
          if (h < 1e-3) continue;                                         // cold: nothing to carry
          const at = node + Math.min(nx - 1, Math.floor((x + 0.5) * cell / gx));
          if (mask[at] < 0.05) continue;                                  // rock: the flow does not reach in
          const fu = u[at], fv = v[at];
          const across = h * Math.min(0.4, Math.abs(fu) * share), down = h * Math.min(0.4, Math.abs(fv) * share);
          if (across > 0) along[fu > 0 ? (x + 1) % gw : (x + gw - 1) % gw] += across;
          if (down > 0) { if (fv > 0) below[x] += down; else heat[above + x] += down; }   // the row above has had its turn
          heat[row + x] = h - across - down;                              // exactly what is handed on
        }
        for (let x = 0; x < gw; x++) heat[row + x] += along[x] + held[x];
        const swap = held; held = below; below = swap;
      }
      const after = (heatRow + rows) % gh * gw;                           // the last row's share for the row after it
      for (let x = 0; x < gw; x++) heat[after + x] += held[x];
      heatRow = (heatRow + rows) % gh;
    },

    draw(ctx) {
      if (!set.count) return;
      ctx.kit.blend('replace');
      set.use();
      const water = Palette.colours.water;
      ctx.gl.uniform3f(set.uniforms.uWater, water[0] / 255, water[1] / 255, water[2] / 255);
      set.draw(ctx);
    },
  });
})();
