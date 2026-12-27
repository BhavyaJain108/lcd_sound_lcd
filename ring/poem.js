/*
  The poem, set and moving: shared by the typeface page (type.html) and the
  animation (index.html). Needs type.js.

  POEMS.setup(canvas, stanzas, firstWord, width, scale, shape, calm, height, columns)
      sizes the canvas for a list of stanzas `width` CSS px wide at `scale`
      canvas px to a CSS px, and returns the block B that the others work on
      (calm: true = nothing moves; height, if given, is how tall the whole
      is to stand, CSS px: its lines are stretched to it; columns: how many
      side by side, 1 if not given; look: how it is set where that differs
      from the page: grow (how much longer its edges bow: SWELL.grow), wave,
      fuzz and fight (how much of the wave, the grainy border and the words'
      pushing: 1 = as the page), shared (WAVE.shared), small (BLOCK.small),
      word (BLOCK.word, the room between two words), even (letters one size on
      every line, a column being this many grid units across; a line's number
      is then its size against that, 0 = as large as fills the column),
      seams (how many times heavier the black lines)).
  POEMS.layout(B, time)   where every letter stands at `time` seconds
  POEMS.field(B, glyphs)  works the stanza out for those places
  POEMS.draw(B, time)     draws it on the canvas and into B.img: white,
                          with alpha 0 where there is none of it
*/
const POEMS = (() => {
  // Each stanza is shown as one packed block, with no typing and no swelling into place.
  // Every letter is a balloon cut by the screen. Its corners stay where the letter's corners are; each straight
  // edge between two corners bows outward into an arc of a circle through them, `grow` longer than the edge.
  // An edge cannot pass through another: where two meet they press together and a black line stays between
  // them, thin inside a word and thicker between one word and the next. Letter and growth are the same white.
  // The poem, a stanza to a sentence. Every line is stretched to the full width, so a line's words decide how
  // wide its letters stand; the number beside it is how tall it stands against letters of their drawn shape
  // (1 = as drawn, less = pressed flat and wide, more = tall and narrow).
  // The common words give way to the others. A word marked ~ is set small and stands low in its line; the
  // room it leaves over its head is taken by the letters of the line above, which come down into it. Two
  // words joined by / are set small one over the other, in the room of one. A whole line of common words
  // is simply a low line.
  // Broken where the width and the sense both allow, each stanza turning on a word:
  //   1  the passive opening is a low line; HYPNOTIZED looms over it.
  //   2  a list going under: SEDATED, is spread flat, BEHAVED & / ORGANIZED are two ranks of one height,
  //      and the sentence runs on past AND to drop its weight on ALGORITHMS.
  //   3  ESCAPE stands up out of it; I HAVE BEEN comes back exactly as it began.
  //   4  ending on PREMIUM / PROPAGANDA, the lockup.
  const POEM = [
    [['I have been', 0.5], ['hypnotized', 1.15], ['~by screens.', 1]],
    [['Comforted,', 1], ['sedated,', 0.6], ['behaved ~&', 0.85], ['organized', 0.85], ['by/my apps ~and', 0.95], ['algorithms.', 1.2]],
    [['~in moments', 0.9], ['~of escape', 1.25], ['I have been', 0.5], ['~able ~to create', 1], ['~a ~few pieces.', 0.9]],
    [['Explore', 0.7], ['~the most', 0.8], ['premium ~of', 0.9], ['propaganda', 1.25]],
  ];
  const BLOCK = { measure: 640,                     // a line this many grid units long is set with letters as drawn; fixes the size of the wave and the black lines
                  letter: 5,                        // room between two letters of a word, grid units
                  word: 11,                         // between two words
                  line: 9,                          // between two lines
                  stanza: 8,                        // and this much more between two stanzas
                  column: 16,                       // between two columns, when the stanzas are set side by side
                  small: 0.52,                      // a common word's size against the words round it
                  flicker: 33,                      // milliseconds between one drawing and the next
                  settle: 3 };                      // the words' places are worked out afresh every this many drawings
  const SWELL = { grow: 0.4,                        // an edge is this much longer than the straight line between its corners
                  out: 5,                           // how far the block may bow past its own box, grid units
                  seam: [1.6, 6.5] };               // the black line between two surfaces: inside a word, and between words; grid units wide
  // The words fight for the room. Each has a push that rises and falls on its own slow, uneven beat. In a line,
  // a word's width is its share of the pushes there, so one swelling squeezes its neighbours; a line's height
  // is its share of the lines' pushes, so a line whose words are swelling grows taller and flattens the others.
  // The block as a whole never changes size.
  const FIGHT = { strength: 0.7,                    // how far a push swings: 0 = nothing moves; at 0.7 a word goes from half to twice its plain share
                  rate: [0.06, 0.2],                // a push rises and falls between this many times a second
                  lines: 0.9 };                     // how much of its words' push a line's height takes (0 = heights hold still)

  // The wave that runs along the border. A sine, but drawn in straight lines: it is only worked out at points a
  // `step` apart and joined up. And a noisy one: each point's height is the sine times a random size, plus a
  // random push, and some points spike. It does not travel. Every point stays where it is and its height
  // swells and sinks, each at its own rate, so the whole line flashes up and dies down unevenly.
  const WAVE = { step: 2.5,                         // length of one straight stretch, grid units
                 length: 11,                        // the sine's wavelength, grid units
                 height: 4.5,                       // a usual peak, grid units
                 size: [0.2, 1.6],                  // each peak is the sine times a random size between these
                 push: 0.9,                         // and is knocked up or down at random by as much as this (1 = a usual peak)
                 spike: [0.16, 2.4],                // share of points that spike, and how many times taller
                 most: 3,                           // no point goes further than this many usual peaks
                 fuzz: 6,                           // the open border is not a clean line: grains of it are thrown this far either side, grid units
                 pulse: [1.5, 5],                   // each point swells and sinks between this many times a second
                 low: 0.08,                         // how much of its height a point keeps at its lowest
                 shared: 0.7 };                     // the wave on a boundary two surfaces share, against the wave on a free one
  function chance(a, b, c) {                        // a number from 0 to 1 fixed by three whole numbers
    let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function wavePoint(k, time, seed) {               // height of the wave's k-th point at `time` seconds, in usual peaks
    let h = Math.sin(k * WAVE.step / WAVE.length * Math.PI * 2)
          * (WAVE.size[0] + (WAVE.size[1] - WAVE.size[0]) * chance(seed, k, 1))
          + (chance(seed, k, 2) - 0.5) * 2 * WAVE.push;
    if (chance(seed, k, 3) < WAVE.spike[0]) h *= WAVE.spike[1];
    const rate = WAVE.pulse[0] + (WAVE.pulse[1] - WAVE.pulse[0]) * chance(seed, k, 4);
    const beat = 0.5 + 0.5 * Math.sin(Math.PI * 2 * (time * rate + chance(seed, k, 5)));
    return Math.max(-WAVE.most, Math.min(WAVE.most, h)) * (WAVE.low + (1 - WAVE.low) * beat);
  }
  // rise over span of an arc `grow` longer than its chord (half-angle a: a / sin a = 1 + grow)
  const riseOf = grow => {
    let lo = 1e-3, hi = Math.PI / 2 - 1e-3;
    for (let i = 0; i < 40; i++) { const a = (lo + hi) / 2; if (a / Math.sin(a) < 1 + grow) lo = a; else hi = a; }
    return Math.tan(lo / 2) / 2;
  };
  const most = riseOf(SWELL.grow);
  // What does not change from one drawing to the next: the block's size, and the arrays worked in.
  // `stanzas` are set one under another, or in `cols` columns side by side.
  // `look` may ask for the block set differently from the page's own way: { grow, wave, fuzz, shared, fight, small, seams },
  // each in place of or against the setting of that name (see the header).
  function setup(c, stanzas, firstWord, full, scale, shape, calm, high, cols, look = {}) {
    cols = Math.max(1, Math.min(cols || 1, stanzas.length));
    let count = firstWord;
    const word = text => {
      const letters = [...text.toUpperCase()].filter(TYPE.has).map(ch => ({ ch, w: TYPE.parts(ch, shape).w }));
      return { id: count++, letters, wide: letters.reduce((a, l) => a + l.w, 0) + BLOCK.letter * (letters.length - 1) };
    };
    const read = ([text, tall], first) => {
      const cells = text.split(/\s+/).map(token => {
        const small = token[0] === '~', rows = (small ? token.slice(1) : token).split('/').map(word);
        const size = rows.length > 1 ? 1 / rows.length : small ? (look.small ?? BLOCK.small) : 1;
        return { rows, small: small && rows.length === 1, wide: Math.max(...rows.map(r => r.wide)) * size };
      });
      return { cells, tall, first, wide: cells.reduce((a, cell) => a + cell.wide, 0) + (look.word ?? BLOCK.word) * (cells.length - 1) };
    };
    const all = stanzas.map(stanza => stanza.map((line, i) => read(line, i === 0)));
    const total = all.reduce((a, st) => a + st.length, 0), columns = [];      // the stanzas in order, each column given about as many lines
    let column = [], lined = 0;
    for (const st of all) {
      if (column.length && columns.length < cols - 1 && lined + st.length / 2 > total * (columns.length + 1) / cols) { columns.push(column); column = []; }
      column.push(...st); lined += st.length;
    }
    columns.push(column);
    cols = columns.length;
    const reach = SWELL.out + WAVE.most * WAVE.height + WAVE.fuzz;                               // room all round for the border, grid units
    const wide = full / (cols + ((cols - 1) * BLOCK.column + 2 * reach) / BLOCK.measure);        // a column's width, CSS px
    const unit = wide / BLOCK.measure * scale, pad = Math.ceil(reach * unit) + 2, colPx = Math.round(wide * scale);   // unit: canvas px to a grid unit, for a plain line
    const between = Math.round(BLOCK.column * unit), gap = BLOCK.line * unit;
    for (const lines of columns) {
      lines.gaps = lines.reduce((a, l, i) => a + (i ? gap + (l.first ? BLOCK.stanza * unit : 0) : 0), 0);
      for (const l of lines) {
        // even: the letters are one size on every line, a column being `look.even` grid units across, and a line is not
        // stretched to fill it. The line's number is then how many times that size it is set (0 = as large as fills the column).
        l.size = look.even ? (l.tall > 0 ? Math.min(l.tall, look.even / l.wide) : look.even / l.wide) : 0;
        l.plain = l.size ? colPx / look.even * l.size * TYPE.H : colPx / l.wide * TYPE.H * l.tall;   // a line's height when nothing is pushing
      }
      lines.ink = lines.reduce((a, l) => a + l.plain, 0);
    }
    // every column stands as tall as the tallest, or as tall as asked: its lines are stretched up or pressed down alike
    const tallest = high ? high * scale - 2 * pad : Math.max(...columns.map(lines => lines.ink + lines.gaps));
    for (const lines of columns) {
      const want = Math.max(lines.ink * 0.3, tallest - lines.gaps);
      for (const l of lines) l.plain *= want / lines.ink;
      lines.ink = want;
    }
    const W = cols * colPx + (cols - 1) * between + 2 * pad, H = Math.round(tallest) + 2 * pad, N = W * H;
    c.width = W; c.height = H; c.style.width = W / scale + 'px'; c.style.height = H / scale + 'px';
    const B = { c, scale, shape, calm, look, rise: look.grow != null ? riseOf(look.grow) : most, words: count - firstWord, cx: c.getContext('2d', { willReadFrequently: true }), W, H, N, unit, pad, columns, gap, colPx, between, out: SWELL.out * unit,
              base: new Uint8Array(N), first: new Float32Array(N), which: new Int32Array(N), U: new Float32Array(N), V: new Float32Array(N),
              ridge: new Uint8Array(N), lower: new Int32Array(N), vx: new Int16Array(N), vy: new Int16Array(N),
              pair: new Int32Array(N), side: new Float32Array(N), along: new Float32Array(N), half: new Float32Array(N),
              span: [], mid: [], dir: [], of: [], R: new Float32Array(4096), K: new Float32Array(4096), img: new ImageData(W, H),
              x0: pad, y0: pad, x1: W - pad - 1, y1: H - pad - 1 };
    B.img.data.fill(255);
    layout(B, 0, true);                             // with nothing pushing: which letters stand over each common word, and take its room from then on
    return B;
  }
  function push(word, time) {                       // how hard a word is pushing now: 1 = its plain share
    const [slow, fast] = FIGHT.rate, a = slow + (fast - slow) * chance(word, 1, 9), b = slow + (fast - slow) * chance(word, 2, 9);
    return Math.exp(FIGHT.strength * (0.62 * Math.sin(Math.PI * 2 * (time * a + chance(word, 3, 9))) + 0.38 * Math.sin(Math.PI * 2 * (time * b * 1.7 + chance(word, 4, 9)))));
  }
  // Where every letter stands now, each word and line at the size its push has won it.
  function layout(B, time, decide) {
    const { columns, unit, pad, gap, colPx, between } = B, glyphs = [], wordGap = (B.look.word ?? BLOCK.word) * unit, inner = gap * 0.6;
    columns.forEach((lines, ci) => {
      const left = pad + ci * (colPx + between);
      for (const line of lines) {
        let sum = 0, weight = 0;
        for (const cell of line.cells) {
          cell.push = 0;
          for (const w of cell.rows) { w.push = B.calm || decide ? 1 : Math.pow(push(w.id, time), B.look.fight ?? 1); cell.push = Math.max(cell.push, w.push); }
          sum += cell.push * cell.wide; weight += cell.wide;
        }
        line.push = Math.pow(sum / weight, FIGHT.lines) * line.plain;
      }
      const pushes = lines.reduce((a, l) => a + l.push, 0);
      let y = pad;
      lines.forEach((line, li) => {
        if (li) y += gap + (line.first ? BLOCK.stanza * unit : 0);
        const n = line.cells.length, sc = line.size ? colPx / B.look.even * line.size : 0;      // even: this line's px to a grid unit
        const high = lines.ink * line.push / pushes, gapPx = sc ? (B.look.word ?? BLOCK.word) * sc : wordGap;
        const room = sc ? line.cells.reduce((a, cell) => a + cell.wide, 0) * sc : colPx - wordGap * (n - 1);
        const shares = line.cells.reduce((a, cell) => a + cell.wide * cell.push, 0);
        let x = left + (sc ? (colPx - room - gapPx * (n - 1)) / 2 : 0);                          // an even line stands in the middle
        for (const cell of line.cells) {
          const wide = room * cell.wide * cell.push / shares, n = cell.rows.length;
          cell.low = cell.small && li > 0;          // a common word stands low, unless nothing is above it to use the room
          const rowHigh = n > 1 ? (high - inner * (n - 1)) / n : cell.low ? high * BLOCK.small : high;
          cell.rows.forEach((w, ri) => {
            const top = n > 1 ? y + ri * (rowHigh + inner) : y + high - rowHigh, ux = wide / w.wide;
            let pen = 0;
            for (const l of w.letters) { l.l = x + pen * ux; l.r = l.l + l.w * ux; l.t = top; l.b = top + rowHigh; l.word = w.id; pen += l.w + BLOCK.letter; }
          });
          x += wide + gapPx;
        }
        y += high;
      });
      // From the bottom line up: the room over a common word goes to the letters of the line above it. Those
      // letters come down into it, and the whole line above shifts sideways so that they stand exactly over it.
      for (let li = lines.length - 1; li > 0; li--) {
        const floor = [], knots = [[left, left]];
        for (const cell of lines[li - 1].cells) floor.push(...cell.rows[cell.rows.length - 1].letters);    // the letters that reach the line above's foot
        for (const cell of lines[li].cells) {
          if (!cell.low) continue;
          const own = cell.rows[0].letters, from = own[0].l, to = own[own.length - 1].r;
          if (decide) {
            cell.over = floor.filter(l => (l.l + l.r) / 2 >= from && (l.l + l.r) / 2 <= to);
            if (!cell.over.length) cell.over = [floor.reduce((a, l) => Math.abs((l.l + l.r) - (from + to)) < Math.abs((a.l + a.r) - (from + to)) ? l : a)];
          }
          const over = cell.over;
          if (!over || !over.length || over[0].l <= knots[knots.length - 1][0]) continue;
          knots.push([over[0].l, Math.max(from, knots[knots.length - 1][1])], [over[over.length - 1].r, to]);
          cell.foot = own[0].t - gap * 0.7;         // how far down they come
        }
        if (knots.length === 1) continue;
        knots.push([left + colPx, left + colPx]);
        const shift = x => {
          let k = 1;
          while (k < knots.length - 1 && x > knots[k][0]) k++;
          const [a, A] = knots[k - 1], [b, Bx] = knots[k];
          return b > a ? A + (Bx - A) * (x - a) / (b - a) : A;
        };
        for (const cell of lines[li - 1].cells) for (const w of cell.rows) for (const l of w.letters) { const a = shift(l.l), b = shift(l.r); l.l = a; l.r = Math.max(b, a + 1); }
        for (const cell of lines[li].cells) if (cell.low && cell.over && cell.foot) for (const l of cell.over) l.b = Math.max(l.b, cell.foot);
      }
      for (const line of lines) for (const cell of line.cells) for (const w of cell.rows) for (const l of w.letters)
        glyphs.push({ c: l.ch, X: Math.round(l.l), Y: Math.round(l.t), ux: (l.r - l.l) / l.w, uy: (l.b - l.t) / TYPE.H, word: l.word });
    });
    return glyphs;
  }
  // For every pixel: which edge's arc covers it, which meeting of two surfaces it is nearest, how far along
  // that and to which side.
  function field(B, glyphs) {
    const most = B.rise;                          // how far this block's edges bow
    const { shape, cx, W, H, N, unit, base, first, which, U, V, ridge, lower, vx, vy, pair, side, along, half, span, mid, dir, of, R, K } = B;
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = '#fff';
    for (const g of glyphs) {                       // the letters themselves
      const { outs, cuts } = TYPE.parts(g.c, shape);
      const trace = polys => { cx.beginPath(); for (const poly of polys) { poly.forEach(([x, y], i) => cx[i ? 'lineTo' : 'moveTo'](g.X + Math.round(x * g.ux), g.Y + Math.round(y * g.uy))); cx.closePath(); } cx.fill(); };
      trace(outs);
      if (cuts.length) { cx.globalCompositeOperation = 'destination-out'; trace(cuts); cx.globalCompositeOperation = 'source-over'; }
    }
    const px = cx.getImageData(0, 0, W, H).data;
    for (let i = 0; i < N; i++) base[i] = px[i * 4 + 3];
    first.fill(Infinity); which.fill(-1); ridge.fill(0); pair.fill(-1);
    span.length = mid.length = dir.length = of.length = 0;
    const leap = (WAVE.most * WAVE.height + WAVE.fuzz) * unit;
    for (const g of glyphs) for (const [x0, y0, x1, y1, ox_, oy_] of TYPE.outline(g.c, shape)) {
      const ax = g.X + Math.round(x0 * g.ux), ay = g.Y + Math.round(y0 * g.uy), bx = g.X + Math.round(x1 * g.ux), by = g.Y + Math.round(y1 * g.uy);
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 1 || span.length >= R.length) continue;
      const tx = (bx - ax) / len, ty = (by - ay) / len, way = (-ty * ox_ + tx * oy_) < 0 ? -1 : 1, nx = -ty * way, ny = tx * way;
      const far = most * len + 1.5 + leap, id = span.length, mx = (ax + bx) / 2, my = (ay + by) / 2, q = len * len / 4, h = most * len;
      span.push(len); mid.push(mx, my); dir.push(tx, ty); of.push(g.word);
      R[id] = (q + h * h) / (2 * h); K[id] = R[id] - h;        // the edge's arc: its radius, and how far below the edge its centre is
      const X0 = Math.max(0, Math.floor(Math.min(ax, bx, ax + nx * far, bx + nx * far))), X1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, ax + nx * far, bx + nx * far)));
      const Y0 = Math.max(0, Math.floor(Math.min(ay, by, ay + ny * far, by + ny * far))), Y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, ay + ny * far, by + ny * far)));
      const limit = most + (1.5 + leap) / len;
      for (let yy = Y0; yy <= Y1; yy++) for (let xx = X0, i = yy * W + X0; xx <= X1; xx++, i++) {
        if (base[i] >= 128) continue;
        const rx = xx + 0.5 - mx, ry = yy + 0.5 - my, u = rx * tx + ry * ty, v = rx * nx + ry * ny;
        if (v <= 0 || u >= len / 2 || u <= -len / 2) continue;
        const k = (q - u * u - v * v) / (2 * v), rad = Math.sqrt(q + k * k), rise = (k >= 0 ? q / (rad + k) : rad - k) / len;      // the arc through both corners and here
        if (rise < first[i] && rise <= limit) { first[i] = rise; which[i] = id; U[i] = u; V[i] = v; }
      }
    }
    // Where the edge that gets there first changes, two surfaces meet. Each such pixel remembers the lower of
    // the two edges, so both sides agree which is which, and whether they belong to different words.
    const FAR = 20000;
    vx.fill(FAR);
    for (let yy = 0; yy < H - 1; yy++) for (let xx = 0, i = yy * W; xx < W - 1; xx++, i++) {
      const a = which[i];
      if (a < 0) continue;
      let b = which[i + 1];
      if (b < 0 || b === a) b = which[i + W];
      if (b >= 0 && b !== a) { ridge[i] = of[a] === of[b] ? 1 : 2; lower[i] = a < b ? a : b; vx[i] = vy[i] = 0; }
    }
    const pull = (i, j, dx, dy) => {                // the step from each pixel to its nearest meeting
      if (vx[j] === FAR) return;
      const nx = vx[j] + dx, ny = vy[j] + dy;
      if (vx[i] === FAR || nx * nx + ny * ny < vx[i] * vx[i] + vy[i] * vy[i]) { vx[i] = nx; vy[i] = ny; }
    };
    for (let yy = 0; yy < H; yy++) for (let xx = 0, i = yy * W; xx < W; xx++, i++) {
      if (xx > 0) pull(i, i - 1, -1, 0);
      if (yy > 0) { pull(i, i - W, 0, -1); if (xx > 0) pull(i, i - W - 1, -1, -1); if (xx < W - 1) pull(i, i - W + 1, 1, -1); }
    }
    for (let yy = H - 1; yy >= 0; yy--) for (let xx = W - 1, i = yy * W + xx; xx >= 0; xx--, i--) {
      if (xx < W - 1) pull(i, i + 1, 1, 0);
      if (yy < H - 1) { pull(i, i + W, 0, 1); if (xx < W - 1) pull(i, i + W + 1, 1, 1); if (xx > 0) pull(i, i + W - 1, -1, 1); }
    }
    const bold = B.seams || B.look.seams || 1;                    // a block may ask for its black lines heavier (B.seams)
    const thin = Math.max(0.5, SWELL.seam[0] * bold * unit / 2 - 0.5), thick = Math.max(0.5, SWELL.seam[1] * bold * unit / 2 - 0.5);
    for (let yy = 0, i = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++, i++) {
      if (vx[i] === FAR || which[i] < 0) continue;
      const rx = xx + vx[i], ry = yy + vy[i], r = ry * W + rx, lo = lower[r];
      pair[i] = lo;
      half[i] = ridge[r] === 2 ? thick : thin;
      side[i] = Math.hypot(vx[i], vy[i]) * (which[i] === lo ? 1 : -1);
      along[i] = (rx + 0.5 - mid[lo * 2]) * dir[lo * 2] + (ry + 0.5 - mid[lo * 2 + 1]) * dir[lo * 2 + 1] + span[lo] / 2;
    }
  }
  function draw(B, time) {
    const { cx, W, H, unit, out, base, which, U, V, span, pair, side, along, half, img, R, K, x0, y0, x1, y1 } = B, d = img.data;
    const st = WAVE.step * unit, tall = WAVE.height * unit * (B.look.wave ?? 1), soft = 2 * unit, points = [], between = [];
    const fuzz = WAVE.fuzz * unit * (B.look.fuzz ?? 1), cell = Math.max(1, Math.round(B.scale)), flick = Math.floor(time * 30);
    for (let e = 0; e < span.length; e++) {         // the wave's points along each edge: free, and shared
      const n = Math.ceil(span[e] / st) + 2, p = new Float32Array(n), q = new Float32Array(n);
      for (let k = 0; k < n; k++) { p[k] = wavePoint(k, time, e + 1) * tall; q[k] = wavePoint(k, time, e + 5001) * tall * (B.look.shared ?? WAVE.shared); }
      points.push(p); between.push(q);
    }
    for (let y = 0, i = 0; y < H; y++) {
      const oy = Math.max(y0 - y, y - y1, 0), gy = Math.imul((y / cell) | 0, 668265263) ^ Math.imul(flick, 974634777);
      for (let x = 0; x < W; x++, i++) {
        let a = base[i];
        if (a < 128) {
          a = 0;
          const e = which[i];
          if (e >= 0) {
            const ox = Math.max(x0 - x, x - x1, 0), up = V[i] + K[e];
            const pos = U[i] + span[e] / 2, at = pos / st, k = Math.floor(at), p = points[e];
            const crackle = (p[k] + (p[k + 1] - p[k]) * (at - k)) * Math.min(1, Math.min(pos, span[e] - pos) / st);    // the wave here; nothing at the corners
            const front = Math.min(R[e] - Math.sqrt(U[i] * U[i] + up * up), out - Math.sqrt(ox * ox + oy * oy));      // how far inside the plain surface, px
            let fold = Infinity, touch = 0;
            const lo = pair[i];
            if (lo >= 0) {
              touch = Math.max(0, Math.min(1, (front - Math.abs(side[i])) / soft + 1));      // 1 where this surface is pressed against the one facing it
              const q = between[lo], bt = Math.max(0, Math.min(q.length - 1.001, along[i] / st)), kb = Math.floor(bt);
              fold = Math.abs(side[i] - (q[kb] + (q[kb + 1] - q[kb]) * (bt - kb)) * touch) - half[i] + 0.5;   // the one line between them, wandering
            }
            const free = front + 0.5 + crackle * (1 - touch);                                // how far inside the open border, px
            let white = free >= fuzz;
            if (!white && free > -fuzz) {                                                    // near the open border: grains, thick close to it and thinning away
              let h = Math.imul((x / cell) | 0, 374761393) ^ gy;
              h = Math.imul(h ^ (h >>> 13), 1274126177);
              const n = ((h ^ (h >>> 16)) & 65535) / 32767.5 - 1;
              white = free + n * Math.abs(n) * fuzz > 0;
            }
            if (white && fold > 0) a = 255 * Math.min(1, fold);                              // the black line between two surfaces stays clean and solid
          }
        } else a = 255;
        d[i * 4 + 3] = a;
      }
    }
    cx.putImageData(img, 0, 0);
  }

  return { POEM, BLOCK, SWELL, FIGHT, WAVE, wavePoint, setup, layout, field, draw };
})();
