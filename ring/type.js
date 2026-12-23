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
  wrapped by word, in one flat colour on a clear ground.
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
  //   color, spread: true to set every letter as its own word (an alphabet).
  function set(canvas, text, { shape = 'cut', proportion = 'tall', cap = 48, color = '#fff', spread = false } = {}) {
    const [sx, sy] = PROPORTION[proportion];
    const list = spread ? [...text.toUpperCase()].filter(c => G[c]).map(c => [c]) : words(text);
    const space = spread ? 12 : SPACE;
    const wide = canvas.clientWidth || canvas.parentNode.clientWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const longest = Math.max(1, ...list.map(wordWidth)) * sx;
    const unit = Math.min(cap / (H * sy), wide / longest);           // CSS px to a grid unit
    const ux = unit * sx * dpr, uy = unit * sy * dpr;                // device px to a grid unit, across and up
    const lines = [[]];
    let pen = 0;
    for (const w of list) {
      const ww = wordWidth(w);
      if (pen > 0 && (pen + space + ww) * ux > wide * dpr + 0.5) { lines.push([]); pen = 0; }
      if (pen > 0) pen += space;
      lines[lines.length - 1].push([pen, w]);
      pen += ww;
    }
    const pitch = Math.round(H * LINE * uy), tail = Math.round(12 * uy);
    canvas.width = Math.round(wide * dpr);
    canvas.height = (lines.length - 1) * pitch + Math.round(H * uy) + tail;
    canvas.style.height = canvas.height / dpr + 'px';
    const cx = canvas.getContext('2d');
    cx.clearRect(0, 0, canvas.width, canvas.height);
    cx.fillStyle = color;
    const trace = (polys, X, Y) => {
      cx.beginPath();
      for (const poly of polys) {
        poly.forEach(([x, y], i) => cx[i ? 'lineTo' : 'moveTo'](X + Math.round(x * ux), Y + Math.round(y * uy)));
        cx.closePath();
      }
      cx.fill();
    };
    lines.forEach((line, row) => {
      const Y = row * pitch;
      for (const [at, w] of line) {
        let x = at;
        for (const c of w) {
          const g = G[c], alt = shape === 'cut' && g.cut || {};
          const X = Math.round(x * ux);
          trace(alt.out || g.out || [r(0, 0, g.w, H)], X, Y);
          const cuts = alt.cuts || g.cuts || [];
          if (cuts.length) {
            cx.globalCompositeOperation = 'destination-out';
            trace(cuts, X, Y);
            cx.globalCompositeOperation = 'source-over';
          }
          x += g.w + GAP;
        }
      }
    });
    return { lines: lines.length, cap: H * unit * sy };
  }

  return { set, glyphs: Object.keys(G) };
})();
