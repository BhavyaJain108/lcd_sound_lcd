'use strict';
// Drawing. Three things live here:
//
//   1. the BUZZ FIELD — the voter-model churn from the interplanetary repo:
//      every frame each pixel may steal the colour of a random pixel nearby.
//      It covers the whole screen. An empty vessel is one colour of static —
//      the colour of the state everything starts as. Each particle re-seeds
//      the pixels around it in the colours of its current state, and heat
//      shows through as brightness, so energy can be seen moving.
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
  const FLAKE_SIZE = 1.08;    // sprite width in spacings, for a particle of size 1
  const HOT_T = 3;            // temperature that reads as white-hot
  const SOFT = 0.16;          // softness of a layer's growing edge, in sprite half-sizes

  // Colour each layer lends to the buzz (roughly its ink, lifted a little).
  const LAYER_RGB = {
    corona:  [246, 240, 96],
    burst:   [58, 142, 60],
    lattice: [168, 230, 165],
    web:     [156, 80, 210],
    star:    [220, 180, 245],
  };

  const R = {
    W: 0, H: 0, dpr: 1, unit: 0,   // unit: screen px per spacing
    field: null, fctx: null, fw: 0, fh: 0, img: null, bufA: null, bufB: null,
    cellOf: null, OFF: null, JIT: null, frame: 0,
    owner: null, ownerDist: null, hot: null, cold: null, glow: null,
    mask: null, maskCtx: null,
    flakes: null, ctx: null, sprites: null, radii: null, spritePx: 0, stacks: new Map(),
    images: null,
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

  // The vessel is measured in spacings; this picks how many screen pixels one
  // spacing is. There is no grid: particles sit wherever the vessel put them.
  function layout(fieldCanvas, flakeCanvas, density) {
    R.W = innerWidth; R.H = innerHeight;
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.unit = Math.max(64, Math.min(R.W, R.H) / density);

    R.field = fieldCanvas; R.fctx = fieldCanvas.getContext('2d');
    R.fw = Math.ceil(R.W / FIELD_SCALE); R.fh = Math.ceil(R.H / FIELD_SCALE);
    fieldCanvas.width = R.fw; fieldCanvas.height = R.fh;
    R.img = R.fctx.createImageData(R.fw, R.fh);
    R.bufA = new Uint32Array(R.fw * R.fh);
    R.bufB = new Uint32Array(R.fw * R.fh);

    // random offsets inside a disc: OFF for stealing, as in the original, and
    // JIT to smear where a pixel looks for its colour, so nothing has an edge
    R.OFF = discOffsets(Math.max(4, Math.round(R.unit / FIELD_SCALE * 0.16)), 11);
    R.JIT = discOffsets(Math.max(4, Math.round(R.unit / FIELD_SCALE * 0.2)), 33);

    R.flakes = flakeCanvas; R.ctx = flakeCanvas.getContext('2d');
    flakeCanvas.width = Math.round(R.W * R.dpr); flakeCanvas.height = Math.round(R.H * R.dpr);
    bakeSprites(Math.min(420, Math.round(R.unit * FLAKE_SIZE * 1.24 * R.dpr)));
    R.mask = document.createElement('canvas');
    R.mask.width = R.mask.height = R.spritePx;
    R.maskCtx = R.mask.getContext('2d');
    return { width: R.W / R.unit, height: R.H / R.unit };
  }

  // Tie the field to a vessel: note which heat cell each field pixel sits
  // over, and start the static as the one colour everything begins in.
  function bind(sim) {
    R.cellOf = new Uint16Array(R.fw * R.fh);
    for (let y = 0, i = 0; y < R.fh; y++) {
      for (let x = 0; x < R.fw; x++, i++) {
        const gx = Math.min(sim.gw - 1, Math.floor((x + 0.5) * FIELD_SCALE / R.unit / Sim.CELL));
        const gy = Math.min(sim.gh - 1, Math.floor((y + 0.5) * FIELD_SCALE / R.unit / Sim.CELL));
        R.cellOf[i] = gy * sim.gw + gx;
      }
    }
    R.owner = new Int16Array(sim.gw * sim.gh);
    R.ownerDist = new Float32Array(sim.gw * sim.gh);
    R.hot = new Float32Array(sim.gw * sim.gh);
    R.cold = new Float32Array((sim.cap + 1) * 12);   // 4 colours per particle; the last entry is bare ground
    R.glow = new Float32Array((sim.cap + 1) * 12);
    flood(sim);
  }

  function flood(sim) {
    const rgb = LAYER_RGB[sim.origin.layers[0]];
    for (let j = 0; j < R.bufA.length; j++) {
      const b = COLD * VOID_SHADES[(hash(j, 3, 5) * 4) | 0];
      R.bufA[j] = pack((rgb[0] * b) | 0, (rgb[1] * b) | 0, (rgb[2] * b) | 0);
    }
  }

  const COLD = 0.46;   // how bright cold static is, against the full layer colour
  const VOID_SHADES = [1, 0.8, 0.62, 0.9];
  const pack = (r, g, b) => 0xFF000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);

  function discOffsets(radius, salt) {
    const off = new Int32Array(4096 * 2);
    for (let k = 0, tries = 0; k < 4096; tries++) {
      const dx = Math.round((hash(k, tries, salt) * 2 - 1) * radius);
      const dy = Math.round((hash(tries, k, salt * 2) * 2 - 1) * radius);
      if ((dx || dy) && dx * dx + dy * dy <= radius * radius) { off[k * 2] = dx; off[k * 2 + 1] = dy; k++; }
    }
    return off;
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

  function paint(entry, layers, shades) {
    for (let k = 0; k < 4; k++) {
      const rgb = LAYER_RGB[layers[k % layers.length]];
      const shade = shades ? shades[k] : k < layers.length ? 1 : 0.62;   // repeats come back darker
      for (let c = 0; c < 3; c++) {
        R.cold[entry * 12 + k * 3 + c] = rgb[c] * shade * COLD;
        R.glow[entry * 12 + k * 3 + c] = (rgb[c] * 0.74 + (255 - rgb[c]) * 0.1) * (0.55 + 0.45 * shade);
      }
    }
  }

  // Before each frame: how hot each heat cell is, which particle (if any) each
  // cell takes its colour from, and the four colours each particle offers.
  function tune(sim) {
    const { gw, gh, cap } = sim, cell = Sim.CELL;
    for (let c = 0; c < R.hot.length; c++) {
      R.hot[c] = Math.min(1, sim.heat[c] / (cell * cell) / Chem.HEAT_CAPACITY / HOT_T);
    }
    R.owner.fill(-1); R.ownerDist.fill(Infinity);
    paint(cap, sim.origin.layers, VOID_SHADES);
    for (let i = 0; i < cap; i++) {
      const t = sim.trans[i];
      if (sim.absent[i] && !t) continue;
      const coming = t && t.from === Sim.VOID, going = t && t.to === Sim.VOID;
      paint(i, going ? t.from.layers : t ? t.to.layers : Chem.STATES[sim.state[i]].layers);
      // its colour reaches as far as it does, growing in and shrinking out with it
      const there = coming ? ease(sim.progress[i]) : going ? 1 - ease(sim.progress[i]) : 1;
      const reach = 0.6 * sim.size[i] * there;
      const x0 = Math.max(0, Math.floor((sim.x[i] - reach) / cell)), x1 = Math.min(gw - 1, Math.floor((sim.x[i] + reach) / cell));
      const y0 = Math.max(0, Math.floor((sim.y[i] - reach) / cell)), y1 = Math.min(gh - 1, Math.floor((sim.y[i] + reach) / cell));
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const d = Math.hypot((gx + 0.5) * cell - sim.x[i], (gy + 0.5) * cell - sim.y[i]);
          if (d < reach + cell * 0.5 && d < R.ownerDist[gy * gw + gx]) { R.ownerDist[gy * gw + gx] = d; R.owner[gy * gw + gx] = i; }
        }
      }
    }
  }

  function stepField(sim) {
    tune(sim);
    const { fw, fh, bufA, bufB, cellOf, OFF, JIT, owner, hot, cold, glow } = R;
    const ground = sim.cap;
    const frame = R.frame++;
    const steal = RESEED + STEAL;
    for (let y = 0, i = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++, i++) {
        let h = (x * 374761393 + y * 668265263 + frame * 1442695041) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h = (h ^ (h >>> 16)) >>> 0;
        const u = h / 4294967296;
        if (u < RESEED) {
          const j = (h >>> 2) & 4095;
          let sx = x + JIT[j * 2], sy = y + JIT[j * 2 + 1];
          if (sx < 0) sx = 0; else if (sx >= fw) sx = fw - 1;
          if (sy < 0) sy = 0; else if (sy >= fh) sy = fh - 1;
          const c = cellOf[sy * fw + sx], o = owner[c], w = hot[c];
          const p = (o < 0 ? ground : o) * 12 + (h & 3) * 3;
          bufB[i] = pack((cold[p] + (glow[p] - cold[p]) * w) | 0,
                         (cold[p + 1] + (glow[p + 1] - cold[p + 1]) * w) | 0,
                         (cold[p + 2] + (glow[p + 2] - cold[p + 2]) * w) | 0);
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

  // Where the soft edge of a transition is, as a fraction of the sprite's
  // half-size. Positive: centre -> out. Negative: out -> in.
  function waveRadius(t, progress) {
    let rIn = 1, rOut = 0;
    const changing = t.from.mask ^ t.to.mask;
    Chem.LAYERS.forEach((name, bit) => {
      if (!(changing >> bit & 1)) return;
      rIn = Math.min(rIn, R.radii[name].rIn);
      rOut = Math.max(rOut, R.radii[name].rOut);
    });
    rIn -= SOFT; rOut += SOFT;   // start fully hidden, end fully shown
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
    const { ctx, dpr, unit } = R;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, R.flakes.width, R.flakes.height);
    for (let i = 0; i < sim.cap; i++) {
      const t = sim.trans[i];
      if (sim.absent[i] && !t) continue;
      const mx = sim.x[i] * unit, my = sim.y[i] * unit;
      const size = unit * FLAKE_SIZE * sim.size[i], half = size / 2;
      const cos = Math.cos(sim.turn[i]) * dpr, sin = Math.sin(sim.turn[i]) * dpr;
      ctx.setTransform(cos, sin, -sin, cos, mx * dpr, my * dpr);   // each sits at its own angle
      // the light sweeps across the vessel, so neighbours glint in turn
      const light = (seconds / LIGHT_SECONDS + sim.x[i] * 0.045 + sim.y[i] * 0.03) % 1;
      if (!t) {
        const state = Chem.STATES[sim.state[i]];
        drawFrames(ctx, f => stackSprite(state, f), light, -half, -half, size);
        continue;
      }
      // Layers on the move fade through a soft edge that travels outwards or
      // inwards. They are gathered on a scratch canvas, masked, then laid
      // down, so they keep their place in the stack.
      const both = t.from.mask & t.to.mask, any = t.from.mask | t.to.mask;
      const edge = waveRadius(t, sim.progress[i]);
      const mg = R.maskCtx, px = R.spritePx;
      let gathering = false;
      const lay = () => {
        if (!gathering) return;
        const c = px / 2;
        const fade = mg.createRadialGradient(c, c, Math.max(0, edge - SOFT) * c, c, c, Math.max(0.001, edge + SOFT) * c);
        fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
        mg.globalCompositeOperation = 'destination-in';
        mg.fillStyle = fade; mg.fillRect(0, 0, px, px);
        mg.globalCompositeOperation = 'source-over';
        ctx.drawImage(R.mask, -half, -half, size, size);
        gathering = false;
      };
      Chem.LAYERS.forEach((name, bit) => {
        if (!(any >> bit & 1)) return;
        if (both >> bit & 1) { lay(); drawLayer(ctx, name, light, -half, -half, size); return; }
        if (!gathering) { mg.clearRect(0, 0, px, px); gathering = true; }
        mg.drawImage(R.sprites[name][Math.floor(light * LIGHT_FRAMES) % LIGHT_FRAMES], 0, 0);   // one light angle is enough mid-move
      });
      lay();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // screen px -> vessel coordinates, in spacings
  function toVessel(x, y) { return [x / R.unit, y / R.unit]; }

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
      const label = `${e.Ea.toFixed(1)} / ${e.stored.toFixed(1)}`;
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
    let y = wrapText(g, 'E is the energy a state stores, in q. Line labels read: activation energy / energy the step stores.', padSide, 30 + font * 1.9, W - 2 * padSide - 190, font * 1.45);
    y = H - padBottom + 26;
    y = wrapText(g, 'Growing runs ' + (tall ? 'down' : 'right') + ': over the first number, and it takes the second out of the heat around it. Shedding runs back over the same first number, returns ' + Math.round(Chem.EFFICIENCY * 100) + '% of the second as heat, and the shed layers land nearby as a new snowflake.', padSide, y, W - 2 * padSide, font * 1.45);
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

  return { loadImages, layout, bind, flood, stepField, drawField, drawFlakes, drawMap, toVessel, R };
})();
