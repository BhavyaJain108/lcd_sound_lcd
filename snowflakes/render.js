'use strict';
// Drawing. Three things live here:
//
//   1. the BUZZ FIELD — the voter-model churn from the interplanetary repo:
//      every frame each pixel may steal the colour of a random pixel nearby.
//      Here each square also re-seeds a few of its pixels in the colours of its
//      current state, brighter and wider the hotter the square is, so every
//      particle sits in a buzzing halo of its own colour.
//   2. the METAL — each drawn layer is relit as brushed metal: its opacity
//      becomes a height map for bevelled edges, plus the turning highlight of
//      circular-brushed metal. Baked once into a ring of light angles.
//   3. the STATE MAP — every state, its rest energy, and every transition.

const Render = (() => {
  const FIELD_SCALE = 2;      // screen px per field px
  const STEAL = 0.30;         // chance a field pixel copies a neighbour, per frame
  const RESEED = 0.045;       // chance a field pixel is re-seeded by its square
  const LIGHT_FRAMES = 16;    // baked light angles
  const LIGHT_SECONDS = 14;   // one turn of the light
  const FLAKE_FILL = 0.96;    // sprite size as a fraction of the square
  const HOT_T = 2.4;          // temperature that reads as white-hot

  // Colour each layer lends to the buzz (roughly its ink, lifted a little).
  const LAYER_RGB = {
    corona:  [246, 240, 96],
    burst:   [58, 142, 60],
    lattice: [168, 230, 165],
    web:     [156, 80, 210],
    star:    [220, 180, 245],
  };

  const R = {
    W: 0, H: 0, dpr: 1, cols: 0, rows: 0, cell: 0, ox: 0, oy: 0,
    field: null, fctx: null, fw: 0, fh: 0, img: null, bufA: null, bufB: null,
    cellOf: null, dist: null, OFF: null, frame: 0,
    palette: null, reachInv: null, gain: null, ring: null,
    flakes: null, ctx: null, sprites: null, radii: null, spritePx: 0, stacks: new Map(),
    images: null, flashes: [],
  };

  function loadImages() {
    return Promise.all(Chem.LAYERS.map(name => new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve([name, im]);
      im.onerror = () => reject(new Error(`could not load layer ${name}`));
      im.src = LAYER_SRC[name];
    }))).then(pairs => { R.images = Object.fromEntries(pairs); });
  }

  // ---------------------------------------------------------------- geometry

  // Squares are equal and tile the screen. Columns fit the width exactly; rows
  // are centred and may run off the top and bottom.
  function chooseGrid(W, H, density) {
    const target = Math.max(72, Math.min(W, H) / density);
    let best = null;
    for (let cols = Math.max(3, Math.round(W / target) - 1); cols <= Math.round(W / target) + 1; cols++) {
      const cell = W / cols, exact = H / cell, rows = Math.max(3, Math.ceil(exact - 0.12));
      const waste = Math.abs(rows - exact) + Math.abs(cell - target) / target;
      if (!best || waste < best.waste) best = { cols, rows, cell, waste };
    }
    return best;
  }

  function layout(fieldCanvas, flakeCanvas, density) {
    R.W = innerWidth; R.H = innerHeight;
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    const g = chooseGrid(R.W, R.H, density);
    R.cols = g.cols; R.rows = g.rows; R.cell = g.cell;
    R.ox = 0; R.oy = (R.H - g.rows * g.cell) / 2;

    R.field = fieldCanvas; R.fctx = fieldCanvas.getContext('2d');
    R.fw = Math.ceil(R.W / FIELD_SCALE); R.fh = Math.ceil(R.H / FIELD_SCALE);
    fieldCanvas.width = R.fw; fieldCanvas.height = R.fh;
    R.img = R.fctx.createImageData(R.fw, R.fh);
    R.bufA = new Uint32Array(R.fw * R.fh).fill(0xFF000000);
    R.bufB = new Uint32Array(R.fw * R.fh).fill(0xFF000000);

    // which square each field pixel belongs to, and how far it is from that
    // square's centre (255 = 0.85 of a square away)
    R.cellOf = new Uint16Array(R.fw * R.fh);
    R.dist = new Uint8Array(R.fw * R.fh);
    for (let y = 0, i = 0; y < R.fh; y++) {
      for (let x = 0; x < R.fw; x++, i++) {
        const sx = (x + 0.5) * FIELD_SCALE - R.ox, sy = (y + 0.5) * FIELD_SCALE - R.oy;
        const cx = Math.min(R.cols - 1, Math.max(0, Math.floor(sx / R.cell)));
        const cy = Math.min(R.rows - 1, Math.max(0, Math.floor(sy / R.cell)));
        R.cellOf[i] = cy * R.cols + cx;
        const d = Math.hypot(sx - (cx + 0.5) * R.cell, sy - (cy + 0.5) * R.cell) / R.cell;
        R.dist[i] = Math.min(255, d * 300);
      }
    }
    const n = R.cols * R.rows;
    R.palette = new Float32Array(n * 12);   // 4 colours per square
    R.reachInv = new Float32Array(n);
    R.gain = new Float32Array(n);
    R.ring = new Float32Array(n).fill(-1);  // radius of a transition's wavefront, or -1

    // random steal offsets inside a disc, as in the original
    const radius = Math.max(4, Math.round(R.cell / FIELD_SCALE * 0.16));
    R.OFF = new Int32Array(4096 * 2);
    for (let k = 0, tries = 0; k < 4096; tries++) {
      const dx = Math.round((hash(k, tries, 11) * 2 - 1) * radius);
      const dy = Math.round((hash(tries, k, 22) * 2 - 1) * radius);
      if ((dx || dy) && dx * dx + dy * dy <= radius * radius) { R.OFF[k * 2] = dx; R.OFF[k * 2 + 1] = dy; k++; }
    }

    R.flakes = flakeCanvas; R.ctx = flakeCanvas.getContext('2d');
    flakeCanvas.width = Math.round(R.W * R.dpr); flakeCanvas.height = Math.round(R.H * R.dpr);
    bakeSprites(Math.min(400, Math.round(R.cell * FLAKE_FILL * R.dpr)));
    R.flashes.length = 0;
    return { cols: R.cols, rows: R.rows };
  }

  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ------------------------------------------------------------------- metal

  function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h), span = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[y * w + x] = acc / span;
        acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / span;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
    return out;
  }

  function bakeSprites(px) {
    R.spritePx = px; R.sprites = {}; R.radii = {}; R.stacks.clear();
    const scratch = document.createElement('canvas');
    scratch.width = scratch.height = px;
    const sg = scratch.getContext('2d', { willReadFrequently: true });
    const half = px / 2;

    for (const name of Chem.LAYERS) {
      sg.clearRect(0, 0, px, px);
      sg.drawImage(R.images[name], 0, 0, px, px);
      const src = sg.getImageData(0, 0, px, px).data;
      const base = LAYER_RGB[name];

      // opacity -> height: a tight blur for the bevel, a wide one for the body
      let hgt = new Float32Array(px * px);
      for (let j = 0; j < px * px; j++) hgt[j] = src[j * 4 + 3] / 255;
      const r1 = Math.max(1, Math.round(px / 150));
      const tight = boxBlur(boxBlur(hgt, px, px, r1), px, px, r1);
      const wide = boxBlur(boxBlur(hgt, px, px, r1 * 3), px, px, r1 * 3);
      const nx = new Float32Array(px * px), ny = new Float32Array(px * px), nz = new Float32Array(px * px);
      const theta = new Float32Array(px * px);
      const strength = px / 26;
      let rIn = 1, rOut = 0;
      for (let y = 0, j = 0; y < px; y++) {
        for (let x = 0; x < px; x++, j++) {
          const xl = Math.max(0, x - 1), xr = Math.min(px - 1, x + 1);
          const yu = Math.max(0, y - 1), yd = Math.min(px - 1, y + 1);
          const hx = 0.65 * (tight[y * px + xr] - tight[y * px + xl]) + 0.35 * (wide[y * px + xr] - wide[y * px + xl]);
          const hy = 0.65 * (tight[yd * px + x] - tight[yu * px + x]) + 0.35 * (wide[yd * px + x] - wide[yu * px + x]);
          const ax = -hx * strength, ay = -hy * strength, len = Math.hypot(ax, ay, 1);
          nx[j] = ax / len; ny[j] = ay / len; nz[j] = 1 / len;
          theta[j] = Math.atan2(y + 0.5 - half, x + 0.5 - half);
          if (src[j * 4 + 3] > 40) {
            const rr = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
            if (rr < rIn) rIn = rr;
            if (rr > rOut) rOut = rr;
          }
        }
      }
      R.radii[name] = { rIn: Math.max(0, rIn - 0.03), rOut: Math.min(1, rOut + 0.03) };

      const frames = [];
      for (let f = 0; f < LIGHT_FRAMES; f++) {
        const phi = 2 * Math.PI * f / LIGHT_FRAMES;
        const lx = Math.cos(phi) * 0.62, ly = Math.sin(phi) * 0.62, lz = 0.5;
        const ll = Math.hypot(lx, ly, lz), Lx = lx / ll, Ly = ly / ll, Lz = lz / ll;
        const hl = Math.hypot(Lx, Ly, Lz + 1), Hx = Lx / hl, Hy = Ly / hl, Hz = (Lz + 1) / hl;
        const out = sg.createImageData(px, px), o = out.data;
        for (let j = 0, q = 0; j < px * px; j++, q += 4) {
          const a = src[q + 3] / 255;
          if (a < 0.012) continue;
          const diff = Math.max(0, nx[j] * Lx + ny[j] * Ly + nz[j] * Lz);
          const nh = Math.max(0, nx[j] * Hx + ny[j] * Hy + nz[j] * Hz);
          const spec = Math.pow(nh, 42);
          // circular-brushed metal: two bright lobes that turn with the light
          const c1 = Math.abs(Math.cos(theta[j] - phi)), s1 = Math.abs(Math.sin(theta[j] - phi));
          const lobe = Math.pow(c1, 9) + 0.3 * Math.pow(s1, 26);
          const body = 0.26 + 0.52 * diff + 0.5 * lobe;
          const glint = 0.95 * spec + 0.34 * lobe * lobe;
          for (let k = 0; k < 3; k++) {
            const albedo = (0.7 * src[q + k] + 0.3 * base[k]) / 255;
            const hot = albedo + (1 - albedo) * 0.78;
            o[q + k] = Math.min(255, 255 * (albedo * body + hot * glint));
          }
          o[q + 3] = 255 * (1 - Math.pow(1 - a, 1.25));
        }
        const c = document.createElement('canvas');
        c.width = c.height = px;
        c.getContext('2d').putImageData(out, 0, 0);
        frames.push(c);
      }
      R.sprites[name] = frames;
    }
  }

  // ---------------------------------------------------------------- the buzz

  const pack = (r, g, b) => 0xFF000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);

  // What each square is seeding this frame.
  function tuneSquares(sim) {
    for (let i = 0; i < sim.n; i++) {
      const t = sim.trans[i];
      const layers = (t ? t.to : Chem.STATES[sim.state[i]]).layers;
      const T = sim.heat[i] / Chem.HEAT_CAPACITY;
      const hot = Math.min(1, T / HOT_T);
      for (let k = 0; k < 4; k++) {
        const rgb = LAYER_RGB[layers[k % layers.length]];
        const shade = k < layers.length ? 1 : 0.62;          // repeats come back darker
        for (let c = 0; c < 3; c++) {
          const cold = rgb[c] * shade * 0.78;
          R.palette[i * 12 + k * 3 + c] = cold + (rgb[c] + (255 - rgb[c]) * 0.3 - cold) * hot;
        }
      }
      R.reachInv[i] = 1 / (300 * (0.6 + 0.36 * hot));
      R.gain[i] = 1 + 0.2 * hot;
      if (t) {
        const edge = waveRadius(t, sim.progress[i]);
        R.ring[i] = edge * FLAKE_FILL * 0.5 * 300;
      } else R.ring[i] = -1;
    }
  }

  function stepField(sim) {
    tuneSquares(sim);
    const { fw, fh, bufA, bufB, cellOf, dist, OFF, palette, reachInv, gain, ring } = R;
    const frame = R.frame++;
    const steal = RESEED + STEAL;
    for (let y = 0, i = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++, i++) {
        let h = (x * 374761393 + y * 668265263 + frame * 1442695041) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h = (h ^ (h >>> 16)) >>> 0;
        const u = h / 4294967296;
        if (u < RESEED) {
          const c = cellOf[i], d = dist[i];
          let b = 1 - d * reachInv[c];
          if (ring[c] >= 0 && Math.abs(d - ring[c]) < 6) {       // the wavefront of a transition
            const p = c * 12 + (h & 3) * 3;
            bufB[i] = pack((palette[p] * 1.5 + 60) | 0, (palette[p + 1] * 1.5 + 60) | 0, (palette[p + 2] * 1.5 + 60) | 0);
          } else if (b <= 0) {
            bufB[i] = 0xFF000000;
          } else {
            b = b * b * gain[c];
            const p = c * 12 + (h & 3) * 3;
            bufB[i] = pack((palette[p] * b) | 0, (palette[p + 1] * b) | 0, (palette[p + 2] * b) | 0);
          }
        } else if (u < steal) {
          const j = (((u - RESEED) / STEAL * 4096) | 0) & 4095;
          let sx = x + OFF[j * 2], sy = y + OFF[j * 2 + 1];
          if (sx < 0) sx = 0; else if (sx >= fw) sx = fw - 1;
          if (sy < 0) sy = 0; else if (sy >= fh) sy = fh - 1;
          bufB[i] = bufA[sy * fw + sx];
        } else {
          bufB[i] = bufA[i];
        }
      }
    }
    R.bufA = bufB; R.bufB = bufA;
  }

  function drawField() {
    new Uint32Array(R.img.data.buffer).set(R.bufA);
    R.fctx.putImageData(R.img, 0, 0);
  }

  // --------------------------------------------------------------- the flakes

  const ease = p => p * p * (3 - 2 * p);

  // Where the edge of a transition is, as a fraction of the sprite's half-size.
  // Positive: centre -> out. Negative: out -> in.
  function waveRadius(t, progress) {
    let rIn = 1, rOut = 0;
    const changing = t.from.mask ^ t.to.mask;
    Chem.LAYERS.forEach((name, bit) => {
      if (!(changing >> bit & 1)) return;
      rIn = Math.min(rIn, R.radii[name].rIn);
      rOut = Math.max(rOut, R.radii[name].rOut);
    });
    const p = ease(progress);
    return t.sign > 0 ? rIn + (rOut - rIn) * p : rOut + (rIn - rOut) * p;
  }

  // One light angle of one layer, cross-faded into the next angle.
  function drawFrames(ctx, frameAt, light, x, y, size) {
    const f = light * LIGHT_FRAMES, f0 = Math.floor(f) % LIGHT_FRAMES, mix = f - Math.floor(f);
    ctx.drawImage(frameAt(f0), x, y, size, size);
    if (mix > 0.03) {
      ctx.globalAlpha = mix;
      ctx.drawImage(frameAt((f0 + 1) % LIGHT_FRAMES), x, y, size, size);
      ctx.globalAlpha = 1;
    }
  }

  function drawLayer(ctx, name, light, x, y, size) {
    drawFrames(ctx, f => R.sprites[name][f], light, x, y, size);
  }

  // A resting state is drawn from a pre-stacked sprite, built the first time
  // that state is seen under that light angle.
  function stackSprite(state, f) {
    const key = state.index * LIGHT_FRAMES + f;
    let c = R.stacks.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = R.spritePx;
      const g = c.getContext('2d');
      for (const name of state.layers) g.drawImage(R.sprites[name][f], 0, 0);
      R.stacks.set(key, c);
    }
    return c;
  }

  function drawFlakes(sim, seconds) {
    const { ctx, dpr, cell } = R;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, R.W, R.H);
    const size = cell * FLAKE_FILL, half = size / 2;
    for (let cy = 0, i = 0; cy < R.rows; cy++) {
      for (let cx = 0; cx < R.cols; cx++, i++) {
        const mx = R.ox + (cx + 0.5) * cell, my = R.oy + (cy + 0.5) * cell;
        if (my + half < 0 || my - half > R.H) continue;
        // the light sweeps across the vessel, so neighbours glint in turn
        const light = (seconds / LIGHT_SECONDS + cx * 0.045 + cy * 0.03) % 1;
        const t = sim.trans[i];
        const state = Chem.STATES[sim.state[i]];
        if (!t) {
          drawFrames(ctx, f => stackSprite(state, f), light, mx - half, my - half, size);
          continue;
        }
        const both = t.from.mask & t.to.mask, any = t.from.mask | t.to.mask;
        const edge = waveRadius(t, sim.progress[i]) * half;
        Chem.LAYERS.forEach((name, bit) => {
          if (!(any >> bit & 1)) return;
          if (both >> bit & 1) { drawLayer(ctx, name, light, mx - half, my - half, size); return; }
          ctx.save();
          ctx.beginPath(); ctx.arc(mx, my, Math.max(0.01, edge), 0, 2 * Math.PI); ctx.clip();
          drawLayer(ctx, name, light, mx - half, my - half, size);
          ctx.restore();
        });
        // the wavefront itself
        const glow = Math.sin(Math.PI * sim.progress[i]);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255,255,255,${0.55 * glow})`;
        ctx.lineWidth = Math.max(1, cell * 0.012);
        ctx.beginPath(); ctx.arc(mx, my, Math.max(0.01, edge), 0, 2 * Math.PI); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    // sparks: a ring racing out from where energy was sent in
    ctx.globalCompositeOperation = 'lighter';
    R.flashes = R.flashes.filter(fl => seconds - fl.at < 0.9);
    for (const fl of R.flashes) {
      const p = (seconds - fl.at) / 0.9;
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - p) * (1 - p)})`;
      ctx.lineWidth = cell * 0.05 * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(fl.x, fl.y, cell * (0.15 + 1.9 * ease(p)), 0, 2 * Math.PI); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function flash(x, y, seconds) { R.flashes.push({ x, y, at: seconds }); }

  // screen px -> square coordinates (fractional, square centres at integers)
  function toSquare(x, y) {
    return [(x - R.ox) / R.cell - 0.5, (y - R.oy) / R.cell - 0.5];
  }

  // ------------------------------------------------------------ the state map

  // Tiers run left to right (top to bottom on a tall screen).
  const MAP_SPOTS = {
    burst: [0, 0], lattice: [0, 0.25], corona: [0, 0.5], web: [0, 0.75], star: [0, 1],
    green: [1, 0.125], purple: [1, 0.875],
    meadow: [2, 0.14], orchid: [2, 0.5], dusk: [2, 0.86],
    full: [3, 0.5],
  };
  // how far along its line each label sits (the corona lines cross the others)
  const MAP_LABEL_AT = { 'corona>meadow': 0.2, 'corona>dusk': 0.2, 'green>orchid': 0.62, 'purple>orchid': 0.62 };
  // on a tall screen the lines run close together, so stagger every label
  const MAP_LABEL_AT_TALL = {
    'burst>green': 0.34, 'lattice>green': 0.62, 'web>purple': 0.34, 'star>purple': 0.62,
    'corona>meadow': 0.2, 'corona>dusk': 0.36, 'green>meadow': 0.3, 'green>orchid': 0.56,
    'purple>orchid': 0.56, 'purple>dusk': 0.3, 'meadow>full': 0.26, 'orchid>full': 0.5, 'dusk>full': 0.74,
  };

  function drawMap(canvas, sim) {
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(3,3,6,0.9)';
    g.fillRect(0, 0, W, H);

    const tall = H > W * 1.15;
    const font = Math.max(10, Math.min(13, Math.min(W, H) / 62));
    const labelH = font * (tall ? 4.5 : 3.2);  // name + energy under each node
    const padTop = tall ? 112 : 84, padBottom = tall ? 70 : 118, padSide = Math.max(40, W * 0.07);
    const long = tall ? H - padTop - padBottom : W - 2 * padSide;
    const cross = tall ? W - 2 * padSide : H - padTop - padBottom;
    // five nodes share the first tier, so they set the size
    const node = Math.max(36, Math.min(120, tall ? Math.min(cross / 5 - 10, long / 4 - labelH - 60) : Math.min(cross / 5 - labelH - 6, long / 6.5)));
    const mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    const spot = id => {
      const [tier, across] = MAP_SPOTS[id];
      if (tall) return [padSide + node / 2 + (cross - node) * across, padTop + node / 2 + (long - node - labelH) * tier / 3];
      return [padSide + node / 2 + (long - node) * tier / 3, padTop + node / 2 + (cross - node - labelH) * across];
    };
    const counts = Sim.census(sim);

    g.textBaseline = 'middle';
    for (const e of Chem.EDGES) {
      const [x0, y0] = spot(e.low.id), [x1, y1] = spot(e.high.id);
      g.strokeStyle = 'rgba(200,200,215,0.28)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    for (const e of Chem.EDGES) {
      const [x0, y0] = spot(e.low.id), [x1, y1] = spot(e.high.id);
      const at = (tall ? MAP_LABEL_AT_TALL : MAP_LABEL_AT)[`${e.low.id}>${e.high.id}`] || 0.5;
      let lx = x0 + (x1 - x0) * at, ly = y0 + (y1 - y0) * at;
      if (tall) {   // keep clear of the text under the upper node
        const top = y0 + node / 2 + labelH + font, bottom = y1 - node / 2 - font;
        ly = top + (bottom - top) * at;
        lx = x0 + (x1 - x0) * (ly - y0) / (y1 - y0);
      }
      const label = `${e.Ea.toFixed(1)} → ${e.released.toFixed(1)}`;
      g.font = `${font}px ${mono}`; g.textAlign = 'center';
      const tw = g.measureText(label).width + 10;
      g.fillStyle = 'rgba(3,3,6,0.92)';
      g.fillRect(lx - tw / 2, ly - font * 0.8, tw, font * 1.6);
      g.fillStyle = '#b9b8c6';
      g.fillText(label, lx, ly);
    }
    for (const s of Chem.STATES) {
      const [x, y] = spot(s.id);
      g.fillStyle = 'rgba(3,3,6,1)';
      g.beginPath(); g.arc(x, y, node * 0.5, 0, 2 * Math.PI); g.fill();
      for (const name of s.layers) g.drawImage(R.sprites[name][2], x - node / 2, y - node / 2, node, node);
      g.font = `${font}px ${mono}`; g.textAlign = 'center';
      g.fillStyle = '#ecebf4';
      g.fillText(s.name, x, y + node / 2 + font * 0.9);
      g.fillStyle = '#8d8c9b';
      if (tall) {
        g.fillText(`E ${s.E.toFixed(1)}`, x, y + node / 2 + font * 2.2);
        g.fillText(`${counts[s.id]} now`, x, y + node / 2 + font * 3.5);
      } else g.fillText(`E ${s.E.toFixed(1)}  ·  ${counts[s.id]} now`, x, y + node / 2 + font * 2.2);
    }

    g.textAlign = 'left';
    g.fillStyle = '#ecebf4'; g.font = `600 ${font + 3}px ${mono}`;
    g.fillText('State map', padSide, 30);
    g.fillStyle = '#8d8c9b'; g.font = `${font}px ${mono}`;
    let y = wrapText(g, 'E is rest energy in q. Line labels read: activation energy → energy given off.', padSide, 30 + font * 1.9, W - 2 * padSide - 190, font * 1.45);
    y = H - padBottom + 26;
    y = wrapText(g, 'Positive transitions run ' + (tall ? 'down' : 'right') + ' and give energy off. The way back needs both numbers added together.', padSide, y, W - 2 * padSide, font * 1.45);
    if (!tall) wrapText(g, 'Series:  ' + Chem.SERIES.map(s => s.path.map(id => Chem.byId[id].name).join(' › ')).join('   ·   '), padSide, y + font * 0.5, W - 2 * padSide, font * 1.45);
  }

  // Draws wrapped text and returns the y of the line after it.
  function wrapText(g, text, x, y, maxWidth, lineHeight) {
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (g.measureText(next).width > maxWidth && line) { g.fillText(line, x, y); y += lineHeight; line = word; }
      else line = next;
    }
    if (line) { g.fillText(line, x, y); y += lineHeight; }
    return y;
  }

  return { loadImages, layout, stepField, drawField, drawFlakes, drawMap, flash, toSquare, R };
})();
