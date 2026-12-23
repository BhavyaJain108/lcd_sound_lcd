'use strict';
// Corals burst. Now and then, where a burst of energy lands on a crowd of
// snowflakes, that coral blooms into a gradient, in one of two ways:
//
//   a POUR  the gradient pours out of the biggest snowflake nearest the spot
//           and spreads over its neighbours in wave after wave;
//   OIL     it wells out of the same snowflake as a thick film that creeps
//           from one neighbour to the next, slowing as it goes, marbles, and
//           thins out patchily the further it gets from the source.
//
// Either way it lies on the snowflakes, not the sea floor, and respects their
// height and shape. The drawing is done by the snowflakes' own shader (see
// "blooms" in render.js); this file only decides when and where, and hands
// each bloom to ctx.kit.blooms. A click on a coral makes it bloom at once.
// The gradients are those of the Palette's current scheme (Palette.blooms(),
// from gradients.js). Key G.
//
// Tunables:
//   EVERY      seconds, at least and at most, between one bloom starting and the next
//   CROWD      a burst must land on at least this many snowflakes
//   NEAR       how far round the spot to look for the snowflake to pour from, spacings
//   POUR, OIL  each kind's reach (spacings; each bloom's is 0.6 to 1.4 times this) and how long it lasts (seconds)
//   OILY       the share of blooms that are oil
//   MARGIN     a bloom is only started within this many screen px of the view

(() => {
  const EVERY = [2.5, 6];
  const CROWD = 3;
  const NEAR = 2.6;
  const POUR = { reach: 12, lasts: 20 };
  const OIL = { reach: 10, lasts: 30 };
  const OILY = 0.5;
  const MARGIN = 160;

  const spot = [0, 0];
  let seen = null, next = 0, sim = null, context = null;

  // Start one at (x, y): out of the biggest, most central snowflake near there.
  function bloom(x, y, ctx) {
    const hits = Sim.gather(sim, x - Math.floor(x / sim.width) * sim.width, y - Math.floor(y / sim.height) * sim.height, NEAR);
    let source = -1, best = -1;
    for (let k = 0; k < hits.length; k++) {
      const i = hits[k];
      if (sim.absent[i]) continue;
      let dx = Math.abs(sim.x[i] - x) % sim.width, dy = Math.abs(sim.y[i] - y) % sim.height;
      if (dx > sim.width / 2) dx = sim.width - dx;
      if (dy > sim.height / 2) dy = sim.height - dy;
      const score = sim.size[i] / (1 + Math.hypot(dx, dy));
      if (score > best) { best = score; source = i; }
    }
    if (source < 0) return false;
    const names = Palette.blooms(), kind = Math.random() < OILY ? OIL : POUR;
    ctx.kit.blooms.add({
      x: sim.x[source], y: sim.y[source], kind: kind === OIL ? 'oil' : 'pour', reach: kind.reach * (0.6 + 0.8 * Math.random()), lasts: kind.lasts,
      gradient: names[(Math.random() * names.length) | 0], start: ctx.seconds,
    });
    return true;
  }

  World.add({
    id: 'blooms', name: 'Corals burst into gradients', stage: 'flakes', order: 45, key: 'g',

    init(ctx) {
      context = ctx;
      ctx.kit.blooms.gradients(GRADIENTS);
      // a click or tap on a coral makes it bloom
      ctx.gl.canvas.addEventListener('pointerup', e => {
        if (!sim || !World.isOn('blooms') || e.pointerType === 'touch' && !e.isPrimary) return;
        ctx.toWorld(e.clientX, e.clientY, spot);
        if (Sim.crowd(sim, spot[0] - Math.floor(spot[0] / sim.width) * sim.width, spot[1] - Math.floor(spot[1] / sim.height) * sim.height, 1.2) >= CROWD) bloom(spot[0], spot[1], ctx);
      });
      World.onChange(() => { if (!World.isOn('blooms')) ctx.kit.blooms.clear(); });   // switched off: nothing left going
    },

    bind(vessel, ctx) {
      sim = vessel; seen = sim.lastBurst; next = ctx.seconds + 1.5;
      ctx.kit.blooms.clear();
    },

    // A burst that lands on a crowd, in or near the view, when one is due.
    step(vessel, dt, ctx) {
      const burst = vessel.lastBurst;
      if (burst === seen) return;
      seen = burst;
      if (!burst || burst.dense < CROWD || ctx.seconds < next) return;
      ctx.toScreen(burst.x, burst.y, spot);
      if (spot[0] < -MARGIN || spot[1] < -MARGIN || spot[0] > ctx.W + MARGIN || spot[1] > ctx.H + MARGIN) return;
      if (bloom(burst.x, burst.y, ctx)) next = ctx.seconds + EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]);
    },
  });
})();
