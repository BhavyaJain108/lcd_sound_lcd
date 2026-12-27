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
//            scheme to a level, stepping outwards) and reels.
//
// Anything else may add to the height buffer between the two (a feature in
// the 'ground' stage with an order between 10 and 60, drawing into
// ctx.height.fbo with kit.blend('add')), and its edges will show too.

(() => {
  const PITCH = 0.62;         // the unseen snowflakes sit about this far apart, times the scale there, spacings
  const TERRACES = 0.2;       // the ground steps down from the rock across the nearest this-much of the surface (as a share of it)
  const PITS = 0.05;          // out on the flat floor beyond, this share of spots go deeper still
  // Far from any rock the floor is restless: mounds and pits that swell up, spread and sink away again, each on its own slow beat.
  const RESTLESS = 0.4;       // the share of spots that hold one, furthest from the rock (none at the foot of the terraces)
  const GROWS = [22, 80];     // near the rock, seconds a layer of ground takes to grow in, stay, be shed and wait
  const TOUCH = 0.3;          // the share of grains on a level of ground that a bloom or a reel colours, per level (up to 0.7)
  const STRIPS = 24;          // the surface is laid out in this many strips
  const FOLLOWS = 4;          // where the rock travels: seconds to lay every strip out again, so the ground keeps up with it
  const BEAT = [9, 46];       // seconds one takes to come and go, shortest to longest
  const SWELL = [1.4, 3.2];   // how much broader than a snowflake's own outline they are
  const EDGE_REACH = 0.1;     // an edge is found by comparing the ground this far either side, spacings
  const EDGE_GRAINS = 0.55;   // a full step facing straight at the light (or away) colours this share of its grains
  const EDGE_LIT = 0.45;      // a grain on an edge facing the light goes this far towards the Palette's `lit` colour
  const EDGE_SHADE = 0.62;    // and one on an edge facing away, this far towards its `shade`

  World.add({
    id: 'ground', name: 'Ground: terraces and pits', stage: 'ground', order: 10,
    init(ctx) {
      const { GLSL, LEVEL } = ctx.kit;
      // vKind: which layer's outline. vData.x: +1 raises the ground, -1 lowers it.
      // (the surface is laid out in strips, each with its own set of shapes, so that it can be laid out again a strip at a time)
      const strip = () => ctx.kit.quads(`${GLSL.HEAD}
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
          float live = 1.0 - smoothstep(reach - 0.3, reach, length(vLocal));
          if (live <= 0.0) discard;
          // the outline blurred and then firmed up: a level area with a sloping edge
          float here = smoothstep(0.07, 0.34, texture(uLayers, vec3(at * 0.5 + 0.5, vKind), 1.5).a) * ${LEVEL.toFixed(2)} * live;
          colour = vData.x > 0.0 ? vec4(here, 0.0, 0.0, 1.0) : vec4(0.0, here, 0.0, 1.0);
        }`);
      this.strips = Array.from({ length: STRIPS }, strip);
    },
    // Lay out the unseen snowflakes of one strip of the surface. Out in the
    // open there are none: that is the floor. Towards the rock there are
    // more, with more layers, each layer a level up, so the ground climbs to
    // the rock in steps shaped like their outlines. And a few spots on the
    // floor get ones that go down instead: pits. Everything about a spot but
    // how near the rock it is comes from its own fixed numbers, so laying a
    // strip out again changes only what the rock's travelling has changed.
    lay(k, ctx) {
      const sim = this.laid, pitch = 0.7, data = [], size = ctx.kit.FLAKE_SIZE, r = this.numbers;
      const cols = Math.max(1, Math.round(sim.width / pitch)), rows = Math.max(1, Math.round(sim.height / pitch));
      for (let row = Math.floor(k * rows / STRIPS), end = Math.floor((k + 1) * rows / STRIPS); row < end; row++) {
        for (let col = 0; col < cols; col++) {
          let a = Math.imul(row * cols + col + 1, 2654435761) | 0;
          for (let n = 0; n < 12; n++) { a = (Math.imul(a, 1664525) + 1013904223) | 0; r[n] = (a >>> 0) / 4294967296; }
          const x = (col + r[0]) * sim.width / cols, y = (row + r[1]) * sim.height / rows;
          const scale = sim.scaleAt(x, y), fill = Math.min(1, (pitch / (PITCH * scale)) ** 2), lie = sim.lie(x, y);
          // 0 out on the floor, 1 at the rock
          const near = Math.min(1, Math.max(0, (lie - (sim.terrain.water - TERRACES)) / TERRACES));
          // 0 at the foot of the terraces, 1 at the spots furthest from any rock
          const floorAt = sim.terrain.water - TERRACES, far = Math.min(1, Math.max(0, (floorAt - lie) / floorAt));
          let layers = 0, way = 1, beat = GROWS[0] + (GROWS[1] - GROWS[0]) * r[2], swell = 1.5;      // near the rock: slow rounds
          if (near > 0) { if (r[3] < fill) layers = Math.min(5, Math.floor(near * 3.6 + r[4] + 0.6)); }
          else if (r[3] < PITS * fill) { way = -1; layers = 1 + ((r[4] * 3) | 0); }
          else if (r[5] < RESTLESS * far * Math.sqrt(far)) {
            way = r[4] < 0.5 ? -1 : 1; layers = 1 + ((r[6] * 3) | 0);
            beat = BEAT[0] + (BEAT[1] - BEAT[0]) * r[2] * r[7];
            swell = SWELL[0] + (SWELL[1] - SWELL[0]) * r[8] * (0.4 + 0.6 * far);
          }
          if (!layers) continue;
          const turn = r[9] * 6.283, gene = 0.7 + r[10] * 0.6;
          const half = swell * size * gene * scale * (0.4 + 0.15 * layers) / 2;   // broad, so neighbours join into terraces
          // which layers' outlines: some of the five, starting anywhere
          const first = (r[11] * 5) | 0, stride = 1 + ((r[6] * 4) | 0);
          for (let n = 0; n < layers; n++) {
            // (each layer keeps its own time, so the outline changes as it goes)
            const own = (r[2] * 7.13 + n * 0.37) % 1;
            data.push(x, y, Math.cos(turn), Math.sin(turn), half, (first + n * stride) % 5, way, own, beat * (0.8 + 0.4 * ((own * 3.7) % 1)), 0);
          }
        }
      }
      this.strips[k].fill(data);
    },
    bind(sim, ctx) {
      if (this.laid === sim) return;            // a restart keeps the same ground
      this.laid = sim; this.next = 0; this.due = 0;
      this.numbers = new Float64Array(12);
      for (let k = 0; k < STRIPS; k++) { if (sim.terrain) this.lay(k, ctx); else this.strips[k].fill([]); }
    },
    // Where the rock travels, the ground follows it: one strip is laid out again every so often, in turn.
    frame(dt, ctx) {
      const sim = this.laid;
      if (!sim || !sim.terrain || !sim.terrain.travel || ctx.seconds < this.due) return;
      this.due = ctx.seconds + FOLLOWS / STRIPS;
      this.lay(this.next, ctx);
      this.next = (this.next + 1) % STRIPS;
    },
    draw(ctx) {
      const gl = ctx.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.height.fbo);
      ctx.kit.blend('add');                     // levels add up
      for (const strip of this.strips) strip.draw(ctx);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  });

  World.add({
    id: 'edges', name: 'Ground: lit and shaded edges', stage: 'ground', order: 60,
    init(ctx) {
      const { GLSL, LEVEL, FULLSCREEN } = ctx.kit, MOST = ctx.kit.blooms.MOST, REELS = ctx.kit.reels.GLSL;
      this.program = ctx.kit.program(FULLSCREEN, `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uHeight;
    uniform ivec2 uSize;
    uniform int uReach;
    uniform uint uFrame;
    uniform vec2 uLight;
    uniform vec4 uLit, uShade;
    // the colours that touch the ground: blooms going on, and reels
    uniform sampler2D uGradients;
    uniform float uTime, uUnitPx;
    uniform int uBlooms;
    uniform vec4 uBloomAt[${MOST}], uBloomIs[${MOST}];
    ${REELS}      // the colour a grain goes towards on an edge facing the light, or away, and how far
    out vec4 colour;
    ${GLSL.PCG}
    float level(ivec2 q) {
      vec4 t = texelFetch(uHeight, clamp(q, ivec2(0), uSize - 1), 0);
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
      // and a reel's colours where one is in.
      float lvl = level(p), touched = 0.0;
      vec3 tint = vec3(0.0);
      if (abs(lvl) > 0.08) {
        float weight = 0.0;
        for (int k = 0; k < ${MOST}; k++) {
          if (k >= uBlooms) break;
          vec4 B = uBloomAt[k], I = uBloomIs[k];
          float reach = I.x * 2.2 + 8.0, away = length(gl_FragCoord.xy - B.xy) / uUnitPx;
          if (away > reach) continue;
          float age = uTime - B.z;
          float here = (1.0 - smoothstep(0.55, 1.0, away / reach)) * smoothstep(0.0, 1.0, age * 1.2 - away / 3.0) * (1.0 - smoothstep(I.z, I.z + I.w + 0.01, age));
          if (here < 0.01) continue;
          float which = mod(floor(age * 0.75 - away / 4.0 - lvl), 5.0);
          tint += here * textureLod(uGradients, vec2((which + 0.5) / 5.0, I.y), 0.0).rgb;
          weight += here; touched = max(touched, here);
        }
        if (weight > 0.0) tint /= weight;
        vec4 reel = reelAt(gl_FragCoord.xy, uTime);
        if (reel.a > 0.0) { tint = mix(tint, reel.rgb, reel.a / (reel.a + touched + 0.0001)); touched = max(touched, reel.a); }
      }
      float grain = float(h.x) / 4294967296.0, edge = min(abs(facing) * ${EDGE_GRAINS.toFixed(2)}, 0.85);
      if (grain < edge) {
        colour = facing > 0.0 ? uLit : uShade;
        colour.rgb = mix(colour.rgb, tint * (facing > 0.0 ? 1.35 : 0.45), 0.7 * touched);     // its edges: the colour, lit or shaded
      } else if (grain < edge + touched * min(0.7, ${TOUCH.toFixed(2)} * abs(lvl))) colour = vec4(tint, 0.9);
      else discard;
    }`);
    },
    draw(ctx) {
      const gl = ctx.gl, u = this.program.uniforms;
      gl.useProgram(this.program.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ctx.height.tex);
      gl.uniform1i(u.uHeight, 0);
      gl.uniform2i(u.uSize, ctx.fw, ctx.fh);
      gl.uniform1i(u.uReach, Math.max(1, Math.round(EDGE_REACH * ctx.unitPx)));
      gl.uniform1ui(u.uFrame, ctx.frame);
      gl.uniform2f(u.uLight, ctx.light[0], ctx.light[1]);
      // the colours that touch it
      const blooms = ctx.kit.blooms;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, blooms.tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uGradients, 2);
      gl.uniform1f(u.uTime, ctx.seconds); gl.uniform1f(u.uUnitPx, ctx.unitPx);
      gl.uniform1i(u.uBlooms, blooms.going);
      if (blooms.going) { gl.uniform4fv(u.uBloomAt, blooms.at); gl.uniform4fv(u.uBloomIs, blooms.is); }
      ctx.kit.reels.give(gl, u);
      const lit = Palette.colours.lit, shade = Palette.colours.shade;      // the colours are the Palette's; how far a grain goes is set here
      gl.uniform4f(u.uLit, lit[0] / 255, lit[1] / 255, lit[2] / 255, EDGE_LIT);
      gl.uniform4f(u.uShade, shade[0] / 255, shade[1] / 255, shade[2] / 255, EDGE_SHADE);
      ctx.kit.blend('mix');
      ctx.kit.fullscreen();
    },
  });
})();
