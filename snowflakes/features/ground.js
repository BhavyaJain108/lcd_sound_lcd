'use strict';
// The relief of the ground: two features that work together.
//
// The ground is one green at every depth. Most of it is the floor: the
// lowest, most stable level. Towards the rock it rises in steps, and here and
// there on the floor it drops into a pit. Those steps are shaped by
// snowflakes that are never seen: each layer of one raises (or, in a pit,
// lowers) the ground under its outline by a level.
//
//   'ground' draws those unseen snowflakes into the height buffer (ctx.height:
//            red is levels up from the floor, green is levels down, each
//            level kit.LEVEL). The ground evolves as the snowflakes do: each
//            layer of it grows in from its centre outwards, stays a while,
//            and is shed from the outside in, then grows again, on its own
//            slow round (slow near the rock, quicker far from it, where there
//            are also mounds and pits that come and go). All are laid out
//            once per vessel and the GPU places (and times) them each frame.
//   'edges'  reads the height buffer and shows only the edges between levels:
//            grains on an edge that faces the light go pale, grains on one
//            facing away go dark. Ground off the floor is also touched by
//            the colours round it: blooms going on (one solid colour of the
//            scheme to a level, stepping outwards).
//
// Anything else may add to the height buffer between the two (a feature in
// the 'ground' stage with an order between 10 and 60, drawing into
// ctx.height.fbo with kit.blend('add')), and its edges will show too.

(() => {
  const PITCH = 0.62;         // the unseen snowflakes sit about this far apart, times the scale there, spacings
  const TERRACES = 0.2;       // the ground steps down from the rock across the nearest this-much of the surface (as a share of it)
  const PITS = 0.05;          // out on the flat floor beyond, this share of spots go deeper still
  // Far from any rock the floor is restless: mounds and pits that swell up, spread and sink away again, each on its own slow beat.
  const RESTLESS = 0.25;      // the share of spots that hold one, furthest from the rock (none at the foot of the terraces)
  // The open floor. some, most: the share of spots where it goes down (or up), by the rock and furthest from any;
  // mounds: the share of those that are mounds, not hollows. Neighbours overlap, so their levels add up:
  // furthest from rock it is ten levels deep and more.
  // levels: how many levels down one spot can go.
  const DEEP = { some: 0.3, most: 0.85, mounds: 0.22, levels: 12 };
  // How many levels up one spot can go: a terrace by the rock, and a mound on the open floor. They narrow as they go up: peaks.
  const HIGH = { terraces: 9, mounds: 10 };
  // The tone of a level. Light does not get far down: for each level below the floor this share more of the grains are
  // black (up to deepMost), and lit edges are fainter by `sink` a level. And the heights catch it: this share more of
  // the grains are silver for each level above (up to highMost). zoomedOut: zoomed right out, how much is left of the
  // lit edges and the silver, so that the floor stays dark from far off.
  const TONE = { deep: 0.07, deepMost: 0.8, sink: 0.13, high: 0.035, highMost: 0.35, zoomedOut: 0.3 };
  // The floor shifts as sand does. While a layer of ground lives (grows in, stays, is shed) it slides this far,
  // spacings, in the wind's direction, then starts again where it began: so the whole relief creeps one way,
  // each piece at its own pace, forming upwind and wearing away downwind.
  const SLIDE = [9, 2.5];
  const GROWS = [14, 50];     // near the rock, seconds a layer of ground takes to grow in, stay, be shed and wait
  // A bloom's colour on the ground knows the depth: it runs down and pools. level: the share of grains it colours on
  // ground at the floor's own level; deep: that much more for each level below (up to most); peak: that much less
  // for each level above (down to least); runs: how much further past the bloom's reach it gets for each level of depth, spacings.
  const POOL = { level: 0.12, deep: 0.075, most: 0.8, peak: 0.03, least: 0.02, runs: 1.0 };
  const TOUCH = 0.3;          // the share of grains on a level of ground that a bloom colours, per level (up to 0.7)
  const ACROSS = 12, DOWN = 8; // the surface is laid out in this many blocks across and down; only those in view are drawn
  const REACH = 8;            // a shape can reach this far out of its block, spacings
  const SHIFT = 6;            // ...and what has changed there swells up or sinks away over this many seconds,
  const STAGGER = 7;          // starting up to this many seconds later, each spot at its own moment, like sand shifting
  const FOLLOWS = 4;          // where the rock travels: a block in view is laid out again when it is this many seconds old
  const BEAT = [6, 26];       // seconds one takes to come and go, shortest to longest
  const SWELL = [1.4, 3.2];   // how much broader than a snowflake's own outline they are
  const EDGE_REACH = 0.1;     // an edge is found by comparing the ground this far either side, spacings
  const EDGE_GRAINS = 0.7;    // a full step facing straight at the light (or away) colours this share of its grains
  const EDGE_LIT = 0.6;       // a grain on an edge facing the light goes this far towards the Palette's `lit` colour
  const EDGE_SHADE = 0.62;    // and one on an edge facing away, this far towards its `shade`

  World.add({
    id: 'ground', name: 'Ground: terraces and pits', stage: 'ground', order: 10,
    init(ctx) {
      const { GLSL, LEVEL } = ctx.kit;
      // vKind: which layer's outline. vData.x: +1 raises the ground, -1 lowers it.
      // (the surface is laid out in blocks, each with its own set of shapes: only those in view are drawn, and
      // a block can be laid out again on its own)
      const first = ctx.kit.quads(`${GLSL.HEAD}
        uniform sampler2DArray uLayers;
        uniform float uTime;
        ${GLSL.QUAD_IN}
        out vec4 colour;
        void main() {
          // The ground evolves as the snowflakes do. Each layer of it grows in
          // from its centre outwards, stays a while, and is shed from the
          // outside in; then, after a pause, grows again. vData.z: seconds
          // one such round takes; vData.y: where in it this layer starts.
          vec2 at = vLocal;
          float beat = fract(uTime / vData.z + vData.y);
          float reach = 1.6 * smoothstep(0.0, 0.3, beat) * (1.0 - smoothstep(0.66, 0.94, beat));
          // And where the rock has travelled the ground changes with it, like
          // sand shifting: a layer that has come to be here swells up slowly
          // from its middle, and one that is no longer here sinks away.
          // vData.w: when that began (seconds; negative: it is going).
          float there = 1.0;
          if (vData.w > 0.0) there = smoothstep(vData.w, vData.w + ${SHIFT.toFixed(1)}, uTime);
          else if (vData.w < 0.0) there = 1.0 - smoothstep(-vData.w, -vData.w + ${SHIFT.toFixed(1)}, uTime);
          if (there <= 0.0) discard;
          reach *= 0.35 + 0.65 * there;
          float live = 1.0 - smoothstep(reach - 0.3, reach, length(vLocal));
          if (live <= 0.0) discard;
          // the outline blurred and then firmed up: a level area with a sloping edge
          float here = smoothstep(0.07, 0.34, texture(uLayers, vec3(at * 0.5 + 0.5, vKind), 1.5).a) * ${LEVEL.toFixed(2)} * live * there;
          colour = vData.x > 0.0 ? vec4(here, 0.0, 0.0, 1.0) : vec4(0.0, here, 0.0, 1.0);
        }`);
      const slide = first.use();
      ctx.gl.uniform2f(slide.uSlide, SLIDE[0], SLIDE[1]);
      this.blocks = Array.from({ length: ACROSS * DOWN }, (_, k) => ({ shapes: k ? ctx.kit.quads(first) : first, laid: -1e9, seen: false }));
    },
    // Lay out the unseen snowflakes of one block of the surface. Out in the
    // open there are none: that is the floor. Towards the rock there are
    // more, with more layers, each layer a level up, so the ground climbs to
    // the rock in steps shaped like their outlines. And a few spots on the
    // floor get ones that go down instead: pits. Everything about a spot but
    // how near the rock it is comes from its own fixed numbers, so laying a
    // block out again changes only what the rock's travelling has changed.
    lay(k, ctx) {
      const sim = this.laid, pitch = 0.7, data = this.data, size = ctx.kit.FLAKE_SIZE, r = this.numbers, floats = ctx.kit.QUAD_FLOATS;
      const cols = Math.max(1, Math.round(sim.width / pitch)), rows = Math.max(1, Math.round(sim.height / pitch));
      const bx = k % ACROSS, by = (k / ACROSS) | 0, { shown, was, turned } = this, now = ctx.seconds;
      // (a block not looked at for a while is simply laid out as it should be now)
      const sudden = now - this.blocks[k].laid > 3 * FOLLOWS;
      let n = 0;
      for (let row = Math.floor(by * rows / DOWN), rowEnd = Math.floor((by + 1) * rows / DOWN); row < rowEnd; row++) {
        for (let col = Math.floor(bx * cols / ACROSS), colEnd = Math.floor((bx + 1) * cols / ACROSS); col < colEnd; col++) {
          let a = Math.imul(row * cols + col + 1, 2654435761) | 0;
          for (let i = 0; i < 12; i++) { a = (Math.imul(a, 1664525) + 1013904223) | 0; r[i] = (a >>> 0) / 4294967296; }
          const x = (col + r[0]) * sim.width / cols, y = (row + r[1]) * sim.height / rows;
          const scale = sim.scaleAt(x, y), fill = Math.min(1, (pitch / (PITCH * scale)) ** 2), lie = sim.lie(x, y);
          // 0 out on the floor, 1 at the rock
          const near = Math.min(1, Math.max(0, (lie - (sim.terrain.water - TERRACES)) / TERRACES));
          // 0 at the foot of the terraces, 1 at the spots furthest from any rock
          const floorAt = sim.terrain.water - TERRACES, far = Math.min(1, Math.max(0, (floorAt - lie) / floorAt));
          // what should be here now: how many layers, and of which kind: 1 a terrace by the rock; 2 a pit;
          // 3 open floor going down, more of it and deeper the further from any rock; 4 a mound on it
          let layers = 0, kind = 0;
          if (near > 0) { if (r[3] < fill) { layers = Math.min(HIGH.terraces, Math.floor(near * (HIGH.terraces - 1.4) + r[4] + 0.6)); kind = 1; } }
          else if (r[3] < PITS * fill) { layers = 4 + ((r[4] * (DEEP.levels - 3)) | 0); kind = 2; }
          else if (r[5] < (DEEP.some + (DEEP.most - DEEP.some) * far) * fill) {
            kind = r[4] < DEEP.mounds ? 4 : 3;
            const most = kind === 4 ? HIGH.mounds : DEEP.levels;
            layers = 1 + Math.min(most - 1, Math.floor((0.2 + far) * most * (0.35 + 0.65 * r[6])));
          }
          const want = layers ? layers + 16 * kind : 0, spot = row * cols + col;
          // What is here changes only by shifting, never at once: from what
          // was to what is, starting at a moment of its own (so that nothing
          // changes block by block), and one change at a time.
          if (sudden || shown[spot] === 255) { shown[spot] = was[spot] = want; turned[spot] = -1e9; }
          else if (want !== shown[spot] && now >= turned[spot] + SHIFT) {
            was[spot] = shown[spot];
            // (one kind does not turn into another: it goes first, and the other comes later)
            shown[spot] = shown[spot] && want && (shown[spot] >> 4) !== (want >> 4) ? 0 : want;
            turned[spot] = now + 0.05 + STAGGER * ((Math.imul(spot + 1, 2654435761) ^ Math.imul((now * 997) | 0, 40503)) >>> 0) / 4294967296;
          }
          const shifting = now < turned[spot] + SHIFT, to = shown[spot], from = shifting ? was[spot] : to;
          const most = Math.max(to & 15, from & 15), least = Math.min(to & 15, from & 15);
          if (!most) continue;
          kind = (to || from) >> 4;
          // up or down; and its size is how much of the slide it makes (see SLIDE): hardly any by the rock, all of it on the open floor
          const way = kind === 1 ? 0.12 : kind === 2 ? -0.4 : kind === 3 ? -1 : 1;
          const beat = kind >= 3 ? BEAT[0] + (BEAT[1] - BEAT[0]) * r[2] * r[7] : GROWS[0] + (GROWS[1] - GROWS[0]) * r[2];      // near the rock: slow rounds
          const swell = kind >= 3 ? SWELL[0] + (SWELL[1] - SWELL[0]) * r[8] * (0.4 + 0.6 * far) : 1.5;
          const turn = r[9] * 6.283, gene = 0.7 + r[10] * 0.6, cos = Math.cos(turn), sin = Math.sin(turn);
          const half = swell * size * gene * scale * (0.4 + 0.15 * Math.min(most, 5) + 0.05 * Math.max(0, most - 5)) / 2;   // broad, so neighbours join into terraces
          // which layers' outlines: some of the five, starting anywhere
          const start = (r[11] * 5) | 0, stride = 1 + ((r[6] * 4) | 0);
          for (let i = 0; i < most && n + floats <= data.length; i++) {
            // (each layer keeps its own time, so the outline changes as it goes)
            const own = (r[2] * 7.13 + i * 0.37) % 1;
            data[n] = x; data[n + 1] = y; data[n + 2] = cos; data[n + 3] = sin; data[n + 4] = half * (way < 0 ? 1.25 - 0.9 * i / most : 1.15 - 0.8 * i / most); data[n + 5] = (start + i * stride) % 5;     // (a hollow narrows as it goes down, and a peak as it goes up)
            data[n + 6] = way; data[n + 7] = own; data[n + 8] = beat * (0.8 + 0.4 * ((own * 3.7) % 1));
            data[n + 9] = i < least ? 0 : (to & 15) > (from & 15) ? turned[spot] : -turned[spot];      // steady, coming or going
            n += floats;
          }
        }
      }
      this.blocks[k].shapes.fill(data, n / floats);
      this.blocks[k].laid = ctx.seconds;
    },
    bind(sim, ctx) {
      if (this.laid === sim) return;            // a restart keeps the same ground
      this.laid = sim;
      this.numbers = new Float64Array(12);
      this.data = new Float32Array(ctx.kit.QUAD_FLOATS * 24000);      // room for one block's shapes
      // for every spot of the layout: what is there (layers + 8 x kind; 255: not laid out yet), what was, and when that began to change
      const spots = Math.max(1, Math.round(sim.width / 0.7)) * Math.max(1, Math.round(sim.height / 0.7));
      this.shown = new Uint8Array(spots).fill(255); this.was = new Uint8Array(spots); this.turned = new Float32Array(spots).fill(-1e9);
      for (const block of this.blocks) { block.laid = -1e9; block.shapes.count = 0; }
    },
    // Which blocks are in view (the short way round the vessel). One that has
    // not been laid out, or (where the rock travels) not lately, is laid out
    // now: the stalest first, a couple a frame.
    frame(dt, ctx) {
      const sim = this.laid;
      if (!sim || !sim.terrain) return;
      const bw = sim.width / ACROSS, bh = sim.height / DOWN, midX = ctx.origin[0] + ctx.view[0] / 2, midY = ctx.origin[1] + ctx.view[1] / 2;
      const stale = sim.terrain.travel ? FOLLOWS : Infinity;
      for (let pass = 0; pass < 2; pass++) {
        let worst = -1, age = 0;
        for (let k = 0; k < this.blocks.length; k++) {
          const block = this.blocks[k];
          let dx = ((k % ACROSS) + 0.5) * bw - midX, dy = (((k / ACROSS) | 0) + 0.5) * bh - midY;
          dx -= Math.round(dx / sim.width) * sim.width; dy -= Math.round(dy / sim.height) * sim.height;
          block.seen = Math.abs(dx) < (ctx.view[0] + bw) / 2 + REACH && Math.abs(dy) < (ctx.view[1] + bh) / 2 + REACH;
          const waited = ctx.seconds - block.laid;
          if (block.seen && waited > age && (block.laid < -1e8 || waited > stale)) { age = waited; worst = k; }
        }
        if (worst < 0) break;
        this.lay(worst, ctx);
      }
    },
    draw(ctx) {
      const gl = ctx.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.height.fbo);
      gl.viewport(0, 0, ctx.height.w, ctx.height.h);
      ctx.kit.blend('add');                     // levels add up
      const bw = this.laid ? this.laid.width / ACROSS : 0, bh = this.laid ? this.laid.height / DOWN : 0, box = this.box || (this.box = [0, 0, 0, 0]);
      for (let k = 0; k < this.blocks.length; k++) {
        const block = this.blocks[k];
        if (!block.seen || block.laid < -1e8) continue;
        box[0] = (k % ACROSS) * bw - REACH; box[1] = ((k / ACROSS) | 0) * bh - REACH; box[2] = box[0] + bw + 2 * REACH; box[3] = box[1] + bh + 2 * REACH;
        block.shapes.draw(ctx, box);
      }
      gl.viewport(0, 0, ctx.fw, ctx.fh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  });

  World.add({
    id: 'edges', name: 'Ground: lit and shaded edges', stage: 'ground', order: 60,
    init(ctx) {
      const { GLSL, LEVEL, FULLSCREEN } = ctx.kit, { MOST, TILE, SLOTS, RUNS } = ctx.kit.blooms;
      this.program = ctx.kit.program(FULLSCREEN, `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uHeight;
    uniform ivec2 uSize;
    uniform int uReach;
    uniform float uFar;               // how much of the lit edges and the silver shows: 1 as the page opens and closer, less zoomed out
    uniform uint uFrame;
    uniform vec2 uLight;
    uniform vec4 uLit, uShade;
    // the colours that touch the ground: blooms going on
    uniform sampler2D uGradients;
    uniform float uTime, uUnitPx;
    uniform sampler2D uTiles;
    uniform vec4 uBloomAt[${MOST}], uBloomIs[${MOST}];
    // the colour a grain goes towards on an edge facing the light, or away, and how far
    out vec4 colour;
    ${GLSL.PCG}
    ${GLSL.GRAINY}
    float level(ivec2 q) {
      vec4 t = texture(uHeight, (vec2(q) + 0.5) / vec2(uSize));          // (the height buffer is coarser than the screen)
      return (t.r - t.g) / ${LEVEL.toFixed(2)};
    }
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy);
      float across = level(p + ivec2(uReach, 0)) - level(p - ivec2(uReach, 0));
      float up = level(p + ivec2(0, uReach)) - level(p - ivec2(0, uReach));
      // a slope faces the light if the ground rises away from it (the buffer's y runs upwards)
      float facing = uLight.x * across - uLight.y * up;
      uint beat = pcg(uvec3(p, 23u)).x & 7u;
      uvec3 h = pcg(uvec3(p, (uFrame + beat) / 8u * 8u + 3u));
      // Ground that stands above the floor, or lies below it, is touched by
      // the colours round it: each level takes one solid colour of a bloom's
      // scheme, stepping outwards and from level to level as a beam does;
      float lvl = level(p), touched = 0.0;
      vec3 tint = vec3(0.0);
      {
        float weight = 0.0;
        // (only the blooms listed for this tile of the screen can reach here)
        ivec2 tile = p / ${TILE};
        vec4 slots = vec4(0.0);
        for (int s = 0; s < ${SLOTS}; s++) {
          if ((s & 3) == 0) slots = texelFetch(uTiles, ivec2(tile.x * ${SLOTS / 4} + s / 4, tile.y), 0);
          int k = int(slots[s & 3] * 255.0 + 0.5) - 1;
          if (k < 0) break;
          vec4 B = uBloomAt[k], I = uBloomIs[k];
          // (the colour runs on past the bloom's reach where the ground is deep)
          float reach = I.x + 3.0 + min(${RUNS.toFixed(1)}, ${POOL.runs.toFixed(2)} * max(-lvl, 0.0)), away = length(gl_FragCoord.xy - B.xy) / uUnitPx;
          if (away > reach) continue;
          float age = uTime - B.z;
          float here = (1.0 - smoothstep(0.55, 1.0, away / reach)) * smoothstep(0.0, 1.0, age * 1.2 - away / 3.0) * (1.0 - smoothstep(I.z, I.z + I.w + 0.01, age));
          if (here < 0.01) continue;
          float which = mod(floor(age * 0.75 - away / 4.0 - lvl), 5.0);
          tint += here * textureLod(uGradients, vec2((which + 0.5) / 5.0, I.y), 0.0).rgb;
          weight += here; touched = max(touched, here);
        }
        if (weight > 0.0) tint /= weight;
      }
      float edge = min(abs(facing) * ${EDGE_GRAINS.toFixed(2)}, 0.85);
      // light does not get far down, and from far off fewer lit edges show
      if (facing > 0.0) edge *= uFar * (lvl < 0.0 ? exp(${TONE.sink.toFixed(2)} * lvl) : 1.0);
      // Three things lie on the ground here, one over the other: the tone of
      // its level (the deep is black, the heights are silver), a bloom's
      // colour pooled on it, and the edge, lit or shaded. Each shows by its
      // share of this pixel (see GLSL.GRAINY).
      float tone = lvl < 0.0 ? min(${TONE.deepMost.toFixed(2)}, ${TONE.deep.toFixed(3)} * -lvl) : uFar * min(${TONE.highMost.toFixed(2)}, ${TONE.high.toFixed(3)} * lvl);
      vec3 rgb = lvl < 0.0 ? uShade.rgb : uLit.rgb;
      float a = (lvl < 0.0 ? 0.85 : 0.5) * grainy(tone, float(h.y) / 4294967296.0);
      float pooled = 0.9 * grainy(touched * (lvl < 0.0 ? min(${POOL.most.toFixed(2)}, ${POOL.level.toFixed(2)} + ${POOL.deep.toFixed(3)} * -lvl) : max(${POOL.least.toFixed(2)}, ${POOL.level.toFixed(2)} - ${POOL.peak.toFixed(3)} * lvl)), float(h.z) / 4294967296.0);
      rgb = mix(rgb, tint, pooled / max(pooled + a * (1.0 - pooled), 0.0001)); a = pooled + a * (1.0 - pooled);
      vec4 rim = facing > 0.0 ? uLit : uShade;
      rim.rgb = mix(rim.rgb, tint * (facing > 0.0 ? 1.35 : 0.45), 0.7 * touched);     // its edges: the colour, lit or shaded
      float edged = rim.a * grainy(edge, float(h.x) / 4294967296.0);
      rgb = mix(rgb, rim.rgb, edged / max(edged + a * (1.0 - edged), 0.0001)); a = edged + a * (1.0 - edged);
      if (a <= 0.003) discard;
      colour = vec4(rgb, a);
    }`);
    },
    draw(ctx) {
      const gl = ctx.gl, u = this.program.uniforms;
      gl.useProgram(this.program.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ctx.height.tex);
      gl.uniform1i(u.uHeight, 0);
      gl.uniform2i(u.uSize, ctx.fw, ctx.fh);
      gl.uniform1i(u.uReach, Math.max(1, Math.round(EDGE_REACH * ctx.unitPx)));
      gl.uniform1f(u.uFar, ctx.zoom >= 1 ? 1 : TONE.zoomedOut + (1 - TONE.zoomedOut) * Math.max(0, (ctx.zoom - 0.385) / 0.615));
      gl.uniform1ui(u.uFrame, ctx.frame);
      gl.uniform2f(u.uLight, ctx.light[0], ctx.light[1]);
      // the colours that touch it
      const blooms = ctx.kit.blooms;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, blooms.tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uGradients, 2);
      gl.uniform1f(u.uTime, ctx.seconds); gl.uniform1f(u.uUnitPx, ctx.unitPx);
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, blooms.tiles);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uTiles, 6);
      if (blooms.going) { gl.uniform4fv(u.uBloomAt, blooms.at); gl.uniform4fv(u.uBloomIs, blooms.is); }
      const lit = Palette.colours.lit, shade = Palette.colours.shade;      // the colours are the Palette's; how far a grain goes is set here
      gl.uniform4f(u.uLit, lit[0] / 255, lit[1] / 255, lit[2] / 255, EDGE_LIT);
      gl.uniform4f(u.uShade, shade[0] / 255, shade[1] / 255, shade[2] / 255, EDGE_SHADE);
      ctx.kit.blend('mix');
      ctx.kit.fullscreen();
    },
  });
})();
