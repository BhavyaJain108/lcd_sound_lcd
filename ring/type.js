/*
  The poem's typeface: capitals cut out of slabs.

  Every letter starts as a solid block and is told apart only by what is cut
  out of it, so nearly all of its box is ink. Drawn on a grid of 6:

    box      60 wide, 48 high (M and W 72, E F L 54, I 24)
    stems    24, so a letter with one counter is 24 + 12 + 24: 48 of its 60 is ink
    counters 12 wide; slits and bites 6
    letters  sit 6 apart, words 24

  Two shapes share the grid:
    'block'  every cut is square to the box
    'cut'    A K M N Q R V W X Y Z & and the comma take slanted cuts

  and two proportions stretch it:
    'tall'   48 wide, 60 high
    'short'  60 wide, 48 high

  TYPE.set(canvas, text, options) lays text out on a 2D canvas, left-aligned,
  wrapped by word, in one flat colour on a clear ground. It returns where every
  word and letter landed, and a paint() that draws one letter, so a page can
  type the text out and work on it word by word.

  TYPE.distance(mask, w, h) gives, for every pixel, how far the nearest marked
  pixel is.

  TYPE.outline(letter, shape) gives the letter's true outline as straight edges
  between its corner points, each with the side the open air is on: what a word
  needs to swell like a balloon cut by the screen.
*/
const TYPE = (() => {
  const H = 48, GAP = 6, SPACE = 24, LINE = 1.25;      // box height; between letters; between words; line pitch, in cap heights
  const r = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

  // w: width. cuts: what is taken out of the block. out: the block itself, when it is not the plain box.
  // cut: what the 'cut' shape uses in place of either.
  const G = {
    A: { w: 60, cuts: [r(24, 12, 36, 18), r(24, 30, 36, 48)],
         cut: { out: [[[0, 48], [12, 0], [48, 0], [60, 48]]],
                cuts: [[[27, 12], [33, 12], [35, 20], [25, 20]], [[24, 48], [26, 32], [34, 32], [36, 48]]] } },
    B: { w: 60, cuts: [r(24, 12, 36, 18), r(24, 30, 36, 36), r(54, 21, 60, 27)] },
    C: { w: 60, cuts: [r(24, 18, 60, 30)] },
    D: { w: 60, cuts: [r(24, 12, 36, 36), r(54, 0, 60, 6), r(54, 42, 60, 48)],
         cut: { out: [[[0, 0], [48, 0], [60, 12], [60, 36], [48, 48], [0, 48]]], cuts: [r(24, 12, 36, 36)] } },
    E: { w: 54, cuts: [r(24, 12, 54, 18), r(24, 30, 54, 36), r(48, 18, 54, 30)] },
    F: { w: 54, cuts: [r(24, 12, 54, 18), r(24, 30, 54, 48), r(48, 18, 54, 30)] },
    G: { w: 60, cuts: [r(24, 12, 60, 18), r(24, 18, 36, 36)] },
    H: { w: 60, cuts: [r(24, 0, 36, 18), r(24, 30, 36, 48)] },
    I: { w: 24, cuts: [] },
    J: { w: 48, cuts: [r(0, 0, 24, 30)] },
    K: { w: 60, cuts: [r(24, 0, 30, 18), r(24, 30, 30, 48), r(48, 18, 60, 30)],
         cut: { cuts: [[[24, 0], [40, 0], [24, 18]], [[24, 48], [40, 48], [24, 30]], [[60, 14], [60, 34], [46, 24]]] } },
    L: { w: 54, cuts: [r(24, 0, 54, 36)] },
    M: { w: 72, cuts: [r(24, 24, 30, 48), r(42, 24, 48, 48), r(33, 0, 39, 12)],
         cut: { cuts: [r(24, 24, 30, 48), r(42, 24, 48, 48), [[24, 0], [48, 0], [36, 18]]] } },
    N: { w: 60, cuts: [r(30, 0, 36, 24), r(24, 24, 30, 48)],
         cut: { cuts: [[[30, 0], [36, 0], [36, 22]], [[24, 26], [24, 48], [30, 48]]] } },
    O: { w: 60, cuts: [r(24, 12, 36, 36)] },
    P: { w: 60, cuts: [r(24, 12, 36, 18), r(24, 30, 60, 48)] },
    Q: { w: 60, out: [r(0, 0, 60, 48), r(36, 48, 54, 56)], cuts: [r(24, 12, 36, 36)],
         cut: { out: [r(0, 0, 60, 48), [[34, 48], [52, 48], [58, 58], [40, 58]]], cuts: [r(24, 12, 36, 36)] } },
    R: { w: 60, cuts: [r(24, 12, 36, 18), r(24, 30, 36, 48), r(54, 21, 60, 27)],
         cut: { cuts: [r(24, 12, 36, 18), [[24, 30], [24, 48], [38, 48]], [[60, 18], [60, 30], [50, 24]]] } },
    S: { w: 60, cuts: [r(24, 12, 60, 18), r(0, 30, 36, 36)] },
    T: { w: 60, cuts: [r(0, 12, 18, 48), r(42, 12, 60, 48)] },
    U: { w: 60, cuts: [r(24, 0, 36, 36)] },
    V: { w: 60, cuts: [r(24, 0, 36, 30), r(0, 36, 6, 48), r(54, 36, 60, 48), r(6, 42, 12, 48), r(48, 42, 54, 48)],
         cut: { out: [[[0, 0], [60, 0], [42, 48], [18, 48]]], cuts: [[[24, 0], [36, 0], [30, 28]]] } },
    W: { w: 72, cuts: [r(24, 0, 30, 24), r(42, 0, 48, 24), r(33, 36, 39, 48)],
         cut: { cuts: [r(24, 0, 30, 24), r(42, 0, 48, 24), [[24, 48], [48, 48], [36, 30]]] } },
    X: { w: 60, cuts: [r(24, 0, 36, 12), r(24, 36, 36, 48), r(0, 18, 6, 30), r(54, 18, 60, 30)],
         cut: { cuts: [[[18, 0], [42, 0], [30, 16]], [[18, 48], [42, 48], [30, 32]], [[0, 12], [0, 36], [14, 24]], [[60, 12], [60, 36], [46, 24]]] } },
    Y: { w: 60, cuts: [r(24, 0, 36, 18), r(0, 30, 18, 48), r(42, 30, 60, 48)],
         cut: { cuts: [[[20, 0], [40, 0], [30, 18]], [[0, 24], [18, 34], [18, 48], [0, 48]], [[60, 24], [42, 34], [42, 48], [60, 48]]] } },
    Z: { w: 60, cuts: [r(0, 12, 36, 18), r(24, 30, 60, 36)],
         cut: { cuts: [[[0, 12], [36, 12], [24, 22], [0, 22]], [[60, 36], [24, 36], [36, 26], [60, 26]]] } },
    '&': { w: 66, cuts: [r(42, 0, 66, 15), r(18, 9, 24, 15), r(24, 30, 36, 36), r(54, 27, 66, 36)],
           cut: { cuts: [r(42, 0, 66, 15), r(18, 9, 24, 15), r(24, 30, 36, 36), [[66, 24], [66, 38], [50, 31]]] } },
    '.': { w: 18, out: [r(0, 30, 18, 48)] },
    ',': { w: 18, out: [[[0, 30], [18, 30], [18, 55], [9, 55], [9, 48], [0, 48]]],
           cut: { out: [[[0, 30], [18, 30], [18, 48], [10, 56], [2, 56], [8, 48], [0, 48]]] } },
    "'": { w: 18, out: [r(0, 0, 18, 18)] },
    '-': { w: 36, out: [r(0, 18, 36, 30)] },
    '!': { w: 24, cuts: [r(0, 30, 24, 36)] },
  };

  const PROPORTION = { tall: [0.8, 1.25], short: [1, 1] };          // how far the grid is stretched across and up
  const words = text => text.toUpperCase().split(/\s+/).filter(Boolean).map(w => [...w].filter(c => G[c]));
  const wordWidth = w => w.reduce((sum, c) => sum + G[c].w, 0) + GAP * Math.max(0, w.length - 1);

  // Lay `text` out on `canvas`, as wide as the canvas's box. Options:
  //   shape 'block' | 'cut', proportion 'tall' | 'short', cap: the most a capital may stand, CSS px,
  //   color, spread: true to set every letter as its own word (an alphabet),
  //   inset: clear margin all round, CSS px, draw: false to lay out and size the canvas without drawing,
  //   fit: how many times larger the type may be than the size at which the longest word fills a line
  //        (1 = no word is ever broken; above 1, words too long for a line break where the line ends).
  // Returns { ux, uy, tail, words: [{ glyphs: [{ c, X, Y }], x0, y0, x1, y1 }], paint(cx, glyph, dx, dy) }, in canvas pixels.
  function set(canvas, text, { shape = 'cut', proportion = 'short', cap = 48, color = '#fff', spread = false, inset = 0, draw = true, fit = 1 } = {}) {
    const [sx, sy] = PROPORTION[proportion];
    const list = spread ? [...text.toUpperCase()].filter(c => G[c]).map(c => [c]) : words(text);
    const space = spread ? 12 : SPACE;
    const full = canvas.clientWidth || canvas.parentNode.clientWidth, wide = full - 2 * inset;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const longest = Math.max(1, ...list.map(wordWidth)) * sx;
    const unit = Math.min(cap / (H * sy), fit * wide / longest);     // CSS px to a grid unit
    const ux = unit * sx * dpr, uy = unit * sy * dpr;                // canvas px to a grid unit, across and up
    const lines = [[]];
    let pen = 0;
    const room = wide * dpr + 0.5;
    for (const w of list) {
      let rest = w;
      while (rest.length) {
        let piece = rest;
        if (wordWidth(rest) * ux > room) {                             // too long for any line: as many letters as fill one
          if (pen > 0) { lines.push([]); pen = 0; }
          let n = 1;
          while (n < rest.length && wordWidth(rest.slice(0, n + 1)) * ux <= room) n++;
          piece = rest.slice(0, n);
        }
        const ww = wordWidth(piece);
        if (pen > 0 && (pen + space + ww) * ux > room) { lines.push([]); pen = 0; }
        if (pen > 0) pen += space;
        lines[lines.length - 1].push([pen, piece]);
        pen += ww;
        rest = rest.slice(piece.length);
        if (rest.length) { lines.push([]); pen = 0; }
      }
    }
    const pitch = Math.round(H * LINE * uy), tail = Math.round(12 * uy), edge = Math.round(inset * dpr), high = Math.round(H * uy);
    canvas.width = Math.round(full * dpr);
    canvas.height = (lines.length - 1) * pitch + high + tail + 2 * edge;
    canvas.style.height = canvas.height / dpr + 'px';
    const cx = canvas.getContext('2d');
    cx.clearRect(0, 0, canvas.width, canvas.height);
    const trace = (to, polys, X, Y) => {
      to.beginPath();
      for (const poly of polys) {
        poly.forEach(([x, y], i) => to[i ? 'lineTo' : 'moveTo'](X + Math.round(x * ux), Y + Math.round(y * uy)));
        to.closePath();
      }
      to.fill();
    };
    const paint = (to, { c, X, Y }, dx = 0, dy = 0) => {
      const g = G[c], alt = shape === 'cut' && g.cut || {};
      to.fillStyle = color;
      trace(to, alt.out || g.out || [r(0, 0, g.w, H)], X + dx, Y + dy);
      const cuts = alt.cuts || g.cuts || [];
      if (cuts.length) {
        to.globalCompositeOperation = 'destination-out';
        trace(to, cuts, X + dx, Y + dy);
        to.globalCompositeOperation = 'source-over';
      }
    };
    const placed = [];
    lines.forEach((line, row) => {
      const Y = edge + row * pitch;
      for (const [at, w] of line) {
        let x = at;
        const glyphs = w.map(c => { const g = { c, X: edge + Math.round(x * ux), Y }; x += G[c].w + GAP; return g; });
        placed.push({ glyphs, x0: glyphs[0].X, y0: Y, x1: edge + Math.round((x - GAP) * ux), y1: Y + high });
      }
    });
    if (draw) for (const w of placed) for (const g of w.glyphs) paint(cx, g);
    return { ux, uy, tail, words: placed, paint };
  }

  // How far every pixel is from the nearest inked one (mask: 1 = ink), in pixels.
  function distance(mask, w, h) {
    const FAR = 1e20, n = Math.max(w, h);
    const f = new Float64Array(n), d = new Float64Array(n), z = new Float64Array(n + 1), v = new Int32Array(n);
    const g = new Float64Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = mask[i] ? 0 : FAR;
    const line = len => {                                 // squared distances along one row or column, from f into d
      let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
      for (let q = 1; q < len; q++) {
        let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
      }
      k = 0;
      for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
    };
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = g[y * w + x];
      line(h);
      for (let y = 0; y < h; y++) g[y * w + x] = d[y];
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) f[x] = g[y * w + x];
      line(w);
      for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]);
    }
    return out;
  }

  // A letter's outline: [[x0, y0, x1, y1, nx, ny], ...] in grid units, (nx, ny) pointing away from the ink.
  // The block and its cuts are several polygons; an edge of any of them is outline only where it has ink
  // on exactly one side, so each is split where the others touch or cross it and every piece is tested.
  const outlines = {};
  function outline(c, shape) {
    const key = shape + c;
    if (outlines[key]) return outlines[key];
    const g = G[c], alt = shape === 'cut' && g.cut || {};
    const outs = alt.out || g.out || [r(0, 0, g.w, H)], cuts = alt.cuts || g.cuts || [];
    const inside = (poly, x, y) => {
      let hit = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    };
    const ink = (x, y) => outs.some(p => inside(p, x, y)) && !cuts.some(p => inside(p, x, y));
    const segs = [];
    for (const poly of [...outs, ...cuts]) poly.forEach((a, i) => segs.push([a, poly[(i + 1) % poly.length]]));
    const found = [], seen = new Set();
    for (const [a, b] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), cutsAt = [0, 1];
      for (const [p, q] of segs) {
        const ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex;
        if (Math.abs(den) > 1e-9) {                        // they cross, or one ends on the other
          const t = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / den, u = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / den;
          if (t > 1e-6 && t < 1 - 1e-6 && u > -1e-6 && u < 1 + 1e-6) cutsAt.push(t);
        } else if (Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) < 1e-9) {      // they lie along each other
          for (const e of [p, q]) { const t = ((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / (len * len); if (t > 1e-6 && t < 1 - 1e-6) cutsAt.push(t); }
        }
      }
      cutsAt.sort((x, y) => x - y);
      const nx = dy / len, ny = -dx / len;
      let run = null;                                       // pieces in a row that are outline, facing the same way, are one edge
      for (let i = 0; i + 1 < cutsAt.length; i++) {
        const t0 = cutsAt[i], t1 = cutsAt[i + 1];
        if (t1 - t0 < 1e-6) continue;
        const mx = a[0] + dx * (t0 + t1) / 2, my = a[1] + dy * (t0 + t1) / 2;
        const one = ink(mx + nx * 0.2, my + ny * 0.2), other = ink(mx - nx * 0.2, my - ny * 0.2);
        const side = one === other ? 0 : one ? -1 : 1;      // which way the open air is
        if (run && side && run.side === side) run.t1 = t1;
        else { if (run) found.push(run); run = side ? { t0, t1, side } : null; }
      }
      if (run) found.push(run);
      while (found.length && !Array.isArray(found[found.length - 1])) {
        const k = found.findIndex(f => !Array.isArray(f)), f = found[k];
        const edge = [a[0] + dx * f.t0, a[1] + dy * f.t0, a[0] + dx * f.t1, a[1] + dy * f.t1, nx * f.side, ny * f.side];
        const name = edge.slice(0, 4).map(v => v.toFixed(3)).join(), back = [edge[2], edge[3], edge[0], edge[1]].map(v => v.toFixed(3)).join();
        if (seen.has(name) || seen.has(back)) found.splice(k, 1); else { seen.add(name); found[k] = edge; }
      }
    }
    return outlines[key] = found;
  }

  // A letter's parts for a page that lays text out itself: its width, the block and what is cut from it.
  function parts(c, shape) {
    const g = G[c], alt = shape === 'cut' && g.cut || {};
    return { w: g.w, outs: alt.out || g.out || [r(0, 0, g.w, H)], cuts: alt.cuts || g.cuts || [] };
  }

  return { set, distance, outline, parts, has: c => !!G[c], H, glyphs: Object.keys(G) };
})();
