'use strict';
// EXAMPLE FEATURE (switched off to start with: key B, or the list of features).
// A faint ring of white grains opens out from where each burst of energy
// lands, and fades. It is here to show the whole interface in one small file:
//
//   step()  watches the vessel            (sim.lastBurst changes when a burst lands)
//   init()  makes what it draws with      (kit.grains: grains of colour in simple shapes, placed on the surface)
//   draw()  places them every frame       (in the 'over' stage: above the snowflakes)
//
// To add a feature of your own: copy this file, change it, and add one
// <script src="features/your-file.js"></script> line to index.html before main.js.

(() => {
  const LASTS = 1.4;        // seconds a ring is there
  const GROWS = 2.2;        // how fast it opens out, spacings per second
  const rings = [];         // { x, y, at }: where and when the latest bursts landed

  World.add({
    id: 'burst-rings', name: 'Example: rings where bursts land', stage: 'over', order: 50, on: false, key: 'b',
    init(ctx) { this.grains = ctx.kit.grains(); },
    bind() { rings.length = 0; this.seen = null; },
    step(sim) {
      if (sim.lastBurst === this.seen) return;
      this.seen = sim.lastBurst;
      rings.push({ x: this.seen.x, y: this.seen.y, at: sim.time });
      if (rings.length > 40) rings.shift();
    },
    draw(ctx) {
      const g = this.grains, now = ctx.sim.time;
      g.clear();
      for (const ring of rings) {
        const age = now - ring.at;
        if (age < 0 || age > LASTS) continue;
        // x, y, half-width, kind (1: a ring), red, green, blue, share of its pixels that become grains
        g.add(ring.x, ring.y, 0.4 + GROWS * age, 1, 1, 1, 1, 0.6 * (1 - age / LASTS));
      }
      ctx.kit.blend('replace');
      g.draw(ctx);
    },
  });
})();
