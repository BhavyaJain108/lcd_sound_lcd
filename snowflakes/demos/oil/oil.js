'use strict';
// Demo, version 2: a rock of snowflakes, and a gradient flowing over it like oil.
//
// The rock is laid out by hand here and nothing reacts: the point is the
// oil. It wells out of the snowflake that is at once the biggest and the
// nearest the middle of the bunch, and creeps outwards in a thick film until
// it covers the rock. The film lies on the snowflakes, not on the sea floor
// between them. It carries the gradient several times over, run after run,
// moving slowly outwards and folding into marbled bands; its lightest parts
// gleam (see "the oil" in render.js).

(() => {
  const stage = document.getElementById('stage'), status = document.getElementById('status'), strip = document.getElementById('strip');
  const ACROSS = 15;          // spacings across the screen's shorter side
  let sim = null, seconds = 0, last = 0, paused = false, which = 4, seed = (Date.now() % 100000) | 1;

  // A bunch of snowflakes: one large one in the middle, the rest packed
  // round it inside a ragged outline, smaller towards the edge.
  function rock() {
    const view = Render.layout(ACROSS);
    sim = Sim.create(view.width, view.height, seed++);
    Sim.empty(sim);
    const rand = sim.rand, cx = sim.width / 2, cy = sim.height / 2;
    const lobes = [rand() * 6.283, rand() * 6.283], reach = Math.min(sim.width, sim.height) * 0.46;
    const put = (x, y, scale, state) => {
      const i = Sim.appear(sim, x, y, state, 1, true);
      sim.trans[i] = null; sim.absent[i] = 0; sim.progress[i] = 0;      // there at once, whole
      sim.scale[i] = scale;
      sim.size[i] = sim.gene[i] * scale * (0.4 + 0.15 * state.layers.length);
      return i;
    };
    const big = put(cx, cy, 2.6, Chem.TOP);
    sim.gene[big] = 1.25; sim.size[big] = 1.25 * 2.6 * (0.4 + 0.15 * 5);
    const byLayers = n => Chem.STATES.filter(s => s.layers.length === n);
    for (let tries = 0; tries < 9000; tries++) {
      const a = rand() * 6.283, edge = reach * (0.72 + 0.2 * Math.sin(3 * a + lobes[0]) + 0.12 * Math.sin(5 * a + lobes[1]));
      const d = Math.sqrt(rand()) * edge, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      const scale = Math.max(0.75, 1.9 - 1.1 * d / reach + 0.35 * (rand() - 0.5));
      // as close as kindling packs them, and clear of the big one
      const hits = Sim.gather(sim, x, y, 3).slice();
      if (hits.some(j => Math.hypot(sim.x[j] - x, sim.y[j] - y) < 0.44 * (scale + sim.scale[j]) / 2 * (j === big ? 1.15 : 1))) continue;
      const layers = [1, 1, 1, 2, 2, 3, 3, 4, 5][Math.min(8, Math.floor(rand() * 9 * (1.15 - 0.5 * d / reach)))];
      const of = byLayers(layers);
      put(x, y, scale, of[(rand() * of.length) | 0]);
    }
    // the source: the biggest and most central of the bunch
    let mx = 0, my = 0, n = 0;
    for (let i = 0; i < sim.high; i++) if (!sim.absent[i]) { mx += sim.x[i]; my += sim.y[i]; n++; }
    mx /= n; my /= n;
    let source = 0, best = -1;
    for (let i = 0; i < sim.high; i++) {
      if (sim.absent[i]) continue;
      const score = sim.size[i] / (1 + Math.hypot(sim.x[i] - mx, sim.y[i] - my));
      if (score > best) { best = score; source = i; }
    }
    Render.R.pour.x = sim.x[source]; Render.R.pour.y = sim.y[source];
    Render.bind(sim);
    Render.look(0, 0);
    seconds = 0; farthest = 0;
    for (let i = 0; i < sim.high; i++) if (!sim.absent[i]) farthest = Math.max(farthest, Math.hypot(sim.x[i] - Render.R.pour.x, sim.y[i] - Render.R.pour.y));
    describe(n);
  }

  function gradient(k) {
    which = ((k % GRADIENTS.length) + GRADIENTS.length) % GRADIENTS.length;
    const g = GRADIENTS[which];
    Render.setGradient(g.stops);
    strip.style.background = 'linear-gradient(to right, ' + g.stops.map(s => `rgb(${s.color.join(',')}) ${(s.position * 100).toFixed(1)}%`).join(', ') + ')';
    describe();
  }

  let count = 0, farthest = 0;
  function describe(n) {
    if (n) count = n;
    status.textContent = `${count} snowflakes  ·  gradient ${which + 1} of ${GRADIENTS.length}: ${GRADIENTS[which].name}  ·  each run of it ${Render.R.pour.run} spacings wide`;
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    if (!paused) seconds += dt;
    // the oil creeps out fast at first and ever more slowly, until it has covered the rock
    Render.R.pour.reach = 0.6 + (farthest + 2.4) * (1 - Math.exp(-seconds / 7));
    Render.draw(sim, seconds, !paused);
    requestAnimationFrame(frame);
  }

  stage.addEventListener('pointerdown', () => gradient(which + 1));
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '9') gradient(+k - 1);
    else if (k === ' ') { paused = !paused; e.preventDefault(); }
    else if (k === 'n') rock();
    else if (k === 'r') seconds = 0;
    else if (k === 'h') document.body.classList.toggle('bare');
  });
  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(rock, 160); });

  Render.loadImages().then(() => {
    Render.init(stage);
    gradient(which);
    rock();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) paused = true;
    requestAnimationFrame(frame);
  }).catch(err => { status.textContent = `Could not start: ${err.message}`; });

  window.pour = { get sim() { return sim; }, Render, gradient, rock };
})();
