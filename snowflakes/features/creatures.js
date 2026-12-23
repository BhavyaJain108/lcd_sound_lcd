'use strict';
// CREATURES (key C, or the list of features).
// Small schools of grain that swim through the open water.
//
// A school is a loose, stretched cluster of a dozen or two creatures; a
// creature is a short dash of a few grains in one pastel of the layers' inks,
// a little paler at the head. They lie on the surface: under the snowflakes
// and their shadows, over the ground's edges. They wrap round with the vessel.
//
// What a school does:
//   - cruises, on a course that wanders;
//   - keeps to the water: it feels the ground ahead and to each side
//     (sim.lie), and turns away from rock before it reaches the shore;
//   - leans towards where it is warm (sim.heat), which is near the rock, so
//     schools tend to work along the shores;
//   - takes fright when a large burst of energy lands close by: it turns
//     away, speeds up, and its creatures scatter before closing up again.
// Its creatures follow their places in the school with a lag, so the school
// bends as it turns.
//
// Nothing here touches the vessel or the static: switched off, it does no
// work and leaves nothing behind. On a vessel without terrain there is no
// open water, so there are no schools.
//
// Tunable constants:
//   AREA_EACH  one school for about this much open water, spacings²
//   MOST       never more schools than this
//   MEMBERS    creatures in a school, fewest and most
//   SPEED      cruising speed, spacings a second
//   LENGTH     half the length of a school, spacings (larger schools run a little longer)
//   SIZE       half the length of one creature, spacings, zoomed right out (each school is a little larger or
//              smaller; zoomed in they are drawn smaller on the surface, by the zoom to the power 0.4, so that
//              they are a few grains long right out and still small dashes right in)
//   LOOK       how far a school feels ahead and to each side (spacings), and how far round the side feelers point (radians)
//   SHY        how far short of the shore it starts to turn, as a share of the surface (the ground's rank)
//   AVOID      how hard it turns away from rock, radians a second
//   WARM       how hard it leans towards warmth, radians a second
//   WANDER     how far its course wanders by itself, radians a second
//   FRIGHT     a burst of at least this many q, within this many spacings, frightens a school
//   CALM       seconds for a fright to fade
//   SHARE      the share of a creature's pixels that become grains
//   INKS       which layers' inks schools take their colour from, and PASTEL how far each is paled

(() => {
  const AREA_EACH = 420;
  const MOST = 80;
  const MEMBERS = [9, 26];
  const SPEED = 1.9;
  const LENGTH = 1.3;
  const SIZE = 0.3;
  const LOOK = [3.2, 2.4, 0.75];
  const SHY = 0.14;
  const AVOID = 5.5;
  const WARM = 0.8;
  const WANDER = 0.45;
  const FRIGHT = [36, 4];
  const CALM = 1.6;
  const SHARE = 0.82;
  const INKS = ['corona', 'web', 'web', 'corona', 'star'];
  const PASTEL = 0.1;

  const PER = MEMBERS[1];
  // schools
  const sx = new Float32Array(MOST), sy = new Float32Array(MOST);       // where, spacings
  const heading = new Float32Array(MOST), turning = new Float32Array(MOST);   // radians (0 = right, clockwise on screen); radians a second
  const fear = new Float32Array(MOST), pace = new Float32Array(MOST), girth = new Float32Array(MOST);
  const phase = new Float32Array(MOST), members = new Uint8Array(MOST), ink = new Uint8Array(MOST);
  // creatures: their places in the school (along and across it, -1..1), where they are from its centre, and what a fright gave them
  const homeX = new Float32Array(MOST * PER), homeY = new Float32Array(MOST * PER);
  const offX = new Float32Array(MOST * PER), offY = new Float32Array(MOST * PER);
  const kickX = new Float32Array(MOST * PER), kickY = new Float32Array(MOST * PER);
  const beat = new Float32Array(MOST * PER);
  let schools = 0, set = null, data = null, tick = 0, seen = null;
  const colours = [];

  const wrap = (v, size) => v - Math.floor(v / size) * size;

  // 0 in open water, rising to 1 at the shore: how much rock there is at (x, y), as a school feels it
  function rock(sim, x, y) {
    const near = (sim.lie(x, y) - (sim.terrain.water - SHY)) / SHY;
    return near < 0 ? 0 : near > 1 ? 1 : near;
  }

  // 0..1: how warm it is at (x, y)
  function warmth(sim, x, y) {
    const gx = Math.floor(wrap(x, sim.width) / Sim.CELL) % sim.gw, gy = Math.floor(wrap(y, sim.height) / Sim.CELL) % sim.gh;
    const h = sim.heat[gy * sim.gw + gx];
    return h / (h + 0.5);
  }

  const FRAG = kit => `${kit.GLSL.HEAD}
    ${kit.GLSL.QUAD_IN}
    ${kit.GLSL.PCG}
    ${kit.GLSL.GRAIN}
    out vec4 colour;
    void main() {
      // a short dash along the way it swims (the quad's own x), fuller towards the head
      float body = 1.0 - (vLocal.x * vLocal.x + 7.0 * vLocal.y * vLocal.y);
      if (body <= 0.0) discard;
      float share = vData.a * smoothstep(0.0, 0.45, body) * (0.78 + 0.22 * vLocal.x);
      if (grain(41u, 4u) >= share) discard;
      // its own colour, paler at the head, with the odd white grain
      float pale = 0.22 * max(vLocal.x, 0.0) + 0.45 * step(0.92, grain(43u, 4u));
      colour = vec4(mix(vData.rgb, vec3(1.0), pale), 1.0);
    }`;

  World.add({
    id: 'creatures', name: 'Creatures: schools in the water', stage: 'ground', order: 70, on: true, key: 'c',

    init(ctx) {
      set = ctx.kit.quads(FRAG(ctx.kit), true);
      data = new Float32Array(MOST * PER * ctx.kit.QUAD_FLOATS);
      const ink = () => { colours.length = 0; for (const name of INKS) colours.push(ctx.kit.RGB[name].map(c => (c + (255 - c) * PASTEL) / 255)); };
      ink();
      Palette.on(ink);                       // the layers' colours can change
    },

    // Put the schools down in open water, each with its own size, pace and colour.
    bind(sim) {
      schools = 0; seen = sim.lastBurst;
      if (!sim.terrain) return;
      const want = Math.min(MOST, Math.round(sim.width * sim.height * (1 - sim.richness) / AREA_EACH));
      for (let tries = 0; tries < want * 40 && schools < want; tries++) {
        const x = Math.random() * sim.width, y = Math.random() * sim.height;
        if (rock(sim, x, y) > 0) continue;
        const k = schools++;
        sx[k] = x; sy[k] = y;
        heading[k] = Math.random() * 6.283; turning[k] = 0; fear[k] = 0;
        pace[k] = 0.75 + Math.random() * 0.5; girth[k] = 0.75 + Math.random() * 0.6;
        phase[k] = Math.random() * 100; ink[k] = (Math.random() * colours.length) | 0;
        members[k] = MEMBERS[0] + ((Math.random() * (MEMBERS[1] - MEMBERS[0] + 1)) | 0);
        for (let m = 0; m < members[k]; m++) {
          const i = k * PER + m, a = Math.random() * 6.283, r = Math.sqrt(Math.random());
          homeX[i] = Math.cos(a) * r; homeY[i] = Math.sin(a) * r * 0.42;       // a stretched cluster
          offX[i] = offY[i] = kickX[i] = kickY[i] = 0;
          beat[i] = Math.random() * 6.283;
        }
      }
    },

    // A large burst close by frightens a school.
    step(sim) {
      if (sim.lastBurst === seen) return;
      const burst = seen = sim.lastBurst;
      if (!burst || burst.q < FRIGHT[0]) return;
      for (let k = 0; k < schools; k++) {
        if (fear[k] > 0.3) continue;
        let dx = sx[k] - burst.x, dy = sy[k] - burst.y;
        dx -= Math.round(dx / sim.width) * sim.width; dy -= Math.round(dy / sim.height) * sim.height;
        if (dx * dx + dy * dy > FRIGHT[1] * FRIGHT[1]) continue;
        fear[k] = 1;
        heading[k] = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.8;          // away from it
        for (let m = 0; m < members[k]; m++) {
          const i = k * PER + m, a = Math.random() * 6.283, kick = 1.5 + 2.5 * Math.random();
          kickX[i] = Math.cos(a) * kick; kickY[i] = Math.sin(a) * kick;
        }
      }
    },

    frame(dt, ctx) {
      const sim = ctx.sim;
      if (!schools || !sim.terrain) return;
      tick++;
      const now = ctx.seconds, follow = 1 - Math.exp(-2.6 * dt), settle = Math.exp(-2.8 * dt), calm = Math.exp(-dt / CALM);
      for (let k = 0; k < schools; k++) {
        // feel the way, every other frame (schools take turns)
        if ((tick + k) & 1) {
          const a = heading[k], x = sx[k], y = sy[k];
          const ahead = rock(sim, x + Math.cos(a) * LOOK[0], y + Math.sin(a) * LOOK[0]);
          const lx = x + Math.cos(a - LOOK[2]) * LOOK[1], ly = y + Math.sin(a - LOOK[2]) * LOOK[1];
          const rx = x + Math.cos(a + LOOK[2]) * LOOK[1], ry = y + Math.sin(a + LOOK[2]) * LOOK[1];
          const left = rock(sim, lx, ly), right = rock(sim, rx, ry);
          // away from rock: towards the clearer side, and hard if it is dead ahead
          let turn = AVOID * (left - right);
          if (ahead > 0.25) turn += AVOID * ahead * (left > right ? 1 : left < right ? -1 : (k & 1 ? 1 : -1));
          // towards warmth, while there is no rock to mind
          if (ahead + left + right < 0.05) turn += WARM * (warmth(sim, rx, ry) - warmth(sim, lx, ly)) * 4;
          turning[k] = turn + WANDER * (Math.sin(now * 0.23 * pace[k] + phase[k]) + 0.6 * Math.sin(now * 0.61 + 2.3 * phase[k]));
        }
        heading[k] += turning[k] * dt;
        fear[k] *= calm;
        const speed = SPEED * pace[k] * (0.85 + 0.15 * Math.sin(now * 0.9 + phase[k])) * (1 + 1.3 * fear[k]);
        const cos = Math.cos(heading[k]), sin = Math.sin(heading[k]);
        sx[k] = wrap(sx[k] + cos * speed * dt, sim.width); sy[k] = wrap(sy[k] + sin * speed * dt, sim.height);
        // its creatures make for their places, which swing round as the school turns, and shake off any fright
        const reach = LENGTH * (0.7 + 0.3 * members[k] / MEMBERS[1]) * (1 + 0.9 * fear[k]);
        for (let m = 0; m < members[k]; m++) {
          const i = k * PER + m, sway = 0.1 * Math.sin(now * 5.5 + beat[i]);
          const tx = (homeX[i] * cos - (homeY[i] + sway) * sin) * reach, ty = (homeX[i] * sin + (homeY[i] + sway) * cos) * reach;
          offX[i] += (tx - offX[i]) * follow + kickX[i] * dt; offY[i] += (ty - offY[i]) * follow + kickY[i] * dt;
          kickX[i] *= settle; kickY[i] *= settle;
        }
      }
    },

    draw(ctx) {
      const sim = ctx.sim;
      if (!schools || !sim.terrain) return;
      const Q = ctx.kit.QUAD_FLOATS, now = ctx.seconds;
      let n = 0;
      for (let k = 0; k < schools; k++) {
        const rgb = colours[ink[k]], half = SIZE * girth[k] / Math.pow(ctx.zoom, 0.4);
        for (let m = 0; m < members[k]; m++) {
          const i = k * PER + m, q = n++ * Q;
          const a = heading[k] + 0.35 * Math.cos(now * 5.5 + beat[i]);        // each one wriggles
          data[q] = wrap(sx[k] + offX[i], sim.width); data[q + 1] = wrap(sy[k] + offY[i], sim.height);
          data[q + 2] = Math.cos(a); data[q + 3] = Math.sin(a);
          data[q + 4] = half; data[q + 5] = 0;
          data[q + 6] = rgb[0]; data[q + 7] = rgb[1]; data[q + 8] = rgb[2]; data[q + 9] = SHARE;
        }
      }
      set.fill(data, n);
      ctx.kit.blend('replace');
      set.draw(ctx);
    },

    // for looking at it from the console: where the schools are
    where() { return Array.from({ length: schools }, (_, k) => [sx[k], sy[k], members[k], fear[k]]); },
  });
})();
