'use strict';
// Corals burst. Now and then, where a burst of energy lands on a crowd of
// snowflakes, that coral blooms into a colour scheme, in one of three ways:
//
//   a BEAM  solid colours beam out of the spot one ring of snowflakes at a
//           time: each snowflake's layers take a colour in turn, top first,
//           and pass it on outwards, glowing as it arrives;
//   a POUR  the gradient pours out of the biggest snowflake nearest the spot
//           and spreads over its neighbours in wave after wave;
//   OIL     it wells out of the same snowflake as a thick film that creeps
//           from one neighbour to the next, slowing as it goes, marbles, and
//           thins out patchily the further it gets from the source.
//
// Either way it lies on the snowflakes and respects their height and shape,
// and it stains the sea round it faintly in far broader, wavering bands.
//
// MOST OF THE ROCK IN VIEW IS ALWAYS BLOOMING. Several times a second the
// feature looks at random spots of rock in and just round the view; if one is
// not within reach of a bloom that is still on the coral, a new bloom starts
// there. So when the page opens the view fills with blooms over a few
// seconds, as one runs off another takes its ground in a different gradient,
// and as the camera floats, rock coming into view blooms too. Blooms left
// well behind the view are dropped.
//
// HOW ELSE ONE STARTS: a burst of energy lands on a crowd in or near the view
// when one is due (see EVERY), or you click a coral.
// HOW ONE ENDS: on the clock, and slowly. When its time on the coral is up
// (`lasts`) it runs off into the water: a pour sends out no more waves and
// the last ones run on to the edge; oil drains off the higher layers and
// clears from the source outwards. Meanwhile the stain in the sea deepens,
// creeps further out, and dissolves over `dissolves` seconds more. No new
// bloom starts while twelve are still going or dissolving (a click still
// does, in place of the oldest).
// HOW ONE SETS OFF ANOTHER: part-way through its time, a bloom may set off
// one more on a crowd near the limit of its reach: smaller, in another
// gradient, and it puts a little heat in there, so that coral really reacts.
// That one may do the same, and there it stops (see CHAIN). The drawing is done by the snowflakes' own shader (see
// "blooms" in render.js); this file only decides when and where, and hands
// each bloom to ctx.kit.blooms. A click on a coral makes it bloom at once.
// The gradients are those of the Palette's current scheme (Palette.blooms(),
// from gradients.js). Key G.
//
// Tunables:
//   EVERY      seconds, at least and at most, between one bloom starting and the next
//   CROWD      a burst must land on at least this many snowflakes
//   NEAR       how far round the spot to look for the snowflake to pour from, spacings
//   BEAM, POUR, OIL  each kind's reach (spacings; each bloom's is 0.6 to 1.4 times this), how long it lasts on
//              the coral, and how long it then takes to run off and dissolve in the water (seconds)
//   SHARE      the share of blooms that are beams, and pours; the rest are oil
//   COVER      keeping the rock in view covered: seconds between looks; how many random spots a look
//              tries; a spot counts as covered within this share of a bloom's reach; and the share of
//              all the places that blooms still on the coral may take (the rest are left for dissolving ones)
//   MARGIN     a bloom is only started within this many screen px of the view
//   CHAIN      how a bloom sets off another: the chance it does; how far through its time; how
//              many times over (generations); the next one's reach against its own; the heat it puts in (q)

(() => {
  const EVERY = [2.5, 6];
  const CROWD = 3;
  const NEAR = 2.6;
  const BEAM = { reach: 15, lasts: 18, dissolves: 20 };
  const SHARE = { beam: 0.7, pour: 0.15 };      // the share of blooms of each kind; the rest are oil
  const POUR = { reach: 14, lasts: 22, dissolves: 22 };
  const OIL = { reach: 12, lasts: 30, dissolves: 26 };
  const COVER = { every: 0.12, tries: 28, within: 0.62, most: 0.7 };
  const MARGIN = 160;
  const CHAIN = { chance: 0.75, after: 0.35, generations: 2, smaller: 0.72, heat: 14 };

  const spot = [0, 0];
  let seen = null, next = 0, look = 0, sim = null, context = null;

  // Start one at (x, y): out of the biggest, most central snowflake near there.
  function bloom(x, y, ctx, parent = null) {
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
    // (none near: it starts on the bare floor, where only the ground and the sea take its colour)
    const roll = Math.random(), kind = roll < SHARE.beam ? BEAM : roll < SHARE.beam + SHARE.pour ? POUR : OIL;
    const names = Palette.blooms();
    let gradient = names[(Math.random() * names.length) | 0];
    if (parent && names.length > 1) while (gradient === parent.gradient) gradient = names[(Math.random() * names.length) | 0];
    ctx.kit.blooms.add({
      x: source < 0 ? x : sim.x[source], y: source < 0 ? y : sim.y[source], kind: kind === OIL ? 'oil' : kind === BEAM ? 'beam' : 'pour', lasts: kind.lasts * (0.7 + 0.8 * Math.random()), dissolves: kind.dissolves, gradient, start: ctx.seconds,
      // (zoomed out they are broader, so that about as many still cover the view)
      reach: parent ? Math.max(4, parent.reach * CHAIN.smaller) : kind.reach * (0.6 + 0.8 * Math.random()) * Math.pow(1 / Math.min(1, ctx.zoom || 1), 0.8),
      generation: parent ? parent.generation + 1 : 0, chained: false,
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
        bloom(spot[0], spot[1], ctx);
      });
      World.onChange(() => { if (!World.isOn('blooms')) ctx.kit.blooms.clear(); });   // switched off: nothing left going
    },

    bind(vessel, ctx) {
      sim = vessel; seen = sim.lastBurst; next = ctx.seconds + 1.5; look = ctx.seconds + 0.5;
      ctx.kit.blooms.clear();
    },

    // A burst that lands on a crowd, in or near the view, when one is due.
    step(vessel, dt, ctx) {
      // a bloom far enough through its time may set off one more, near the limit of its reach
      const going = ctx.kit.blooms.list;
      for (let k = 0; k < going.length; k++) {
        const b = going[k];
        if (b.chained || ctx.seconds - b.start < CHAIN.after * b.lasts) continue;
        b.chained = true;
        if (b.generation >= CHAIN.generations || Math.random() >= CHAIN.chance || going.length >= ctx.kit.blooms.MOST) continue;
        for (let tries = 0; tries < 8; tries++) {
          const a = Math.random() * 6.283, d = b.reach * (0.7 + 0.5 * Math.random());
          const x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d;
          const wx = x - Math.floor(x / vessel.width) * vessel.width, wy = y - Math.floor(y / vessel.height) * vessel.height;
          if (Sim.crowd(vessel, wx, wy, 1.2) < CROWD) continue;
          if (bloom(x, y, ctx, b)) { Sim.inject(vessel, wx, wy, CHAIN.heat, 1.2); break; }
        }
      }
      // Keep the rock in view covered. First drop the blooms left well behind the view.
      const far = MARGIN * 2.5;
      for (let k = going.length - 1; k >= 0; k--) {
        const b = going[k], edge = far + b.reach * 2 * ctx.unit;
        ctx.toScreen(b.x, b.y, spot);
        if (spot[0] < -edge || spot[1] < -edge || spot[0] > ctx.W + edge || spot[1] > ctx.H + edge) going.splice(k, 1);
      }
      if (ctx.seconds >= look) {
        look = ctx.seconds + COVER.every;
        let onCoral = 0;
        for (let k = 0; k < going.length; k++) if (ctx.seconds - going[k].start < going[k].lasts) onCoral++;
        if (going.length < ctx.kit.blooms.MOST && onCoral < COVER.most * ctx.kit.blooms.MOST) {
          // of a handful of random spots in view, rock or bare floor, the one furthest outside every bloom still going
          let bx = 0, by = 0, best = 0;
          for (let tries = 0; tries < COVER.tries; tries++) {
            ctx.toWorld(-MARGIN + Math.random() * (ctx.W + 2 * MARGIN), -MARGIN + Math.random() * (ctx.H + 2 * MARGIN), spot);
            const x = spot[0] - Math.floor(spot[0] / vessel.width) * vessel.width, y = spot[1] - Math.floor(spot[1] / vessel.height) * vessel.height;
            let clear = 9;                               // how far outside the nearest bloom's cover, in reaches
            for (let k = 0; k < going.length && clear > 0; k++) {
              const b = going[k];
              if (ctx.seconds - b.start > b.lasts - 2) continue;        // running off: its ground is free again
              let dx = Math.abs(b.x - x) % vessel.width, dy = Math.abs(b.y - y) % vessel.height;
              if (dx > vessel.width / 2) dx = vessel.width - dx;
              if (dy > vessel.height / 2) dy = vessel.height - dy;
              clear = Math.min(clear, Math.hypot(dx, dy) / (COVER.within * b.reach) - 1);
            }
            if (clear > best) { best = clear; bx = x; by = y; }
          }
          if (best > 0) bloom(bx, by, ctx);
        }
      }
      const burst = vessel.lastBurst;
      if (burst === seen) return;
      seen = burst;
      if (!burst || burst.dense < CROWD || ctx.seconds < next || going.length >= ctx.kit.blooms.MOST) return;   // never push one out before it has dissolved
      ctx.toScreen(burst.x, burst.y, spot);
      if (spot[0] < -MARGIN || spot[1] < -MARGIN || spot[0] > ctx.W + MARGIN || spot[1] > ctx.H + MARGIN) return;
      if (bloom(burst.x, burst.y, ctx)) next = ctx.seconds + EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]);
    },
  });
})();
