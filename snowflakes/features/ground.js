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
//            level kit.LEVEL). Near the rock they never change. Far from
//            any rock the floor is restless: mounds and pits swell up, spread
//            and sink away, each on its own slow beat, so the contours there
//            keep changing shape. All are laid out once per vessel and the
//            GPU places (and times) them each frame.
//   'edges'  reads the height buffer and shows only the edges between levels:
//            grains on an edge that faces the light go pale, grains on one
//            facing away go dark. Level ground is left alone.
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
      this.shapes = ctx.kit.quads(`${GLSL.HEAD}
        uniform sampler2DArray uLayers;
        uniform float uTime;
        ${GLSL.QUAD_IN}
        out vec4 colour;
        void main() {
          // vData.z: seconds it takes to come and go (0: it never changes); vData.y: where in that it starts
          vec2 at = vLocal;
          float live = 1.0;
          if (vData.z > 0.0) {
            float beat = fract(uTime / vData.z + vData.y);
            live = smoothstep(0.0, 0.3, beat) * (1.0 - smoothstep(0.6, 1.0, beat));
            at /= mix(0.45, 1.0, smoothstep(0.0, 0.8, beat));          // it spreads as it goes
            if (abs(at.x) > 1.0 || abs(at.y) > 1.0) discard;
          }
          // the outline blurred and then firmed up: a level area with a sloping edge
          float here = smoothstep(0.07, 0.34, texture(uLayers, vec3(at * 0.5 + 0.5, vKind), 1.5).a) * ${LEVEL.toFixed(2)} * live;
          colour = vData.x > 0.0 ? vec4(here, 0.0, 0.0, 1.0) : vec4(0.0, here, 0.0, 1.0);
        }`);
    },
    // Lay out the unseen snowflakes. Out in the open there are none: that is
    // the floor. Towards the rock there are more, with more layers, each
    // layer a level up, so the ground climbs to the rock in steps shaped like
    // their outlines. And a few spots on the floor get ones that go down
    // instead: pits.
    bind(sim, ctx) {
      if (this.laid === sim) return;            // a restart keeps the same ground
      this.laid = sim;
      const pitch = 0.7, data = [], size = ctx.kit.FLAKE_SIZE;
      if (sim.terrain) {
        let a = 12345;
        const rand = () => { a = (Math.imul(a, 1664525) + 1013904223) | 0; return (a >>> 0) / 4294967296; };
        const cols = Math.max(1, Math.round(sim.width / pitch)), rows = Math.max(1, Math.round(sim.height / pitch));
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const x = (col + rand()) * sim.width / cols, y = (row + rand()) * sim.height / rows;
            const scale = sim.scaleAt(x, y), fill = Math.min(1, (pitch / (PITCH * scale)) ** 2);
            // 0 out on the floor, 1 at the rock
            const near = Math.min(1, Math.max(0, (sim.lie(x, y) - (sim.terrain.water - TERRACES)) / TERRACES));
            let layers = 0, way = 1;
            // 0 at the foot of the terraces, 1 at the spots furthest from any rock
            const floorAt = sim.terrain.water - TERRACES, far = Math.min(1, Math.max(0, (floorAt - sim.lie(x, y)) / floorAt));
            let beat = 0, swell = 1.5;
            if (near > 0) { if (rand() < fill) layers = Math.min(5, Math.floor(near * 3.6 + rand())); }
            else if (rand() < PITS * fill) { way = -1; layers = 1 + ((rand() * 3) | 0); }
            else if (rand() < RESTLESS * far * Math.sqrt(far)) {
              way = rand() < 0.5 ? -1 : 1; layers = 1 + ((rand() * 3) | 0);
              beat = BEAT[0] + (BEAT[1] - BEAT[0]) * rand() * rand();
              swell = SWELL[0] + (SWELL[1] - SWELL[0]) * rand() * (0.4 + 0.6 * far);
            }
            if (!layers) continue;
            const turn = rand() * 6.283, gene = 0.7 + rand() * 0.6;
            const half = swell * size * gene * scale * (0.4 + 0.15 * layers) / 2;   // broad, so neighbours join into terraces
            const order = Chem.LAYERS.map((_, k) => k).sort(() => rand() - 0.5).slice(0, layers);
            // (each layer of a restless one keeps its own time, so its outline changes as it goes)
            for (const layer of order) data.push(x, y, Math.cos(turn), Math.sin(turn), half, layer, way, rand(), beat * (0.8 + 0.4 * rand()), 0);
          }
        }
      }
      this.shapes.fill(data);
    },
    draw(ctx) {
      const gl = ctx.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.height.fbo);
      ctx.kit.blend('add');                     // levels add up
      this.shapes.draw(ctx);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  });

  World.add({
    id: 'edges', name: 'Ground: lit and shaded edges', stage: 'ground', order: 60,
    init(ctx) {
      const { GLSL, LEVEL, FULLSCREEN } = ctx.kit;
      this.program = ctx.kit.program(FULLSCREEN, `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uHeight;
    uniform ivec2 uSize;
    uniform int uReach;
    uniform uint uFrame;
    uniform vec2 uLight;
    uniform vec4 uLit, uShade;      // the colour a grain goes towards on an edge facing the light, or away, and how far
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
      if (float(h.x) / 4294967296.0 >= min(abs(facing) * ${EDGE_GRAINS.toFixed(2)}, 0.85)) discard;
      colour = facing > 0.0 ? uLit : uShade;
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
      const lit = Palette.colours.lit, shade = Palette.colours.shade;      // the colours are the Palette's; how far a grain goes is set here
      gl.uniform4f(u.uLit, lit[0] / 255, lit[1] / 255, lit[2] / 255, EDGE_LIT);
      gl.uniform4f(u.uShade, shade[0] / 255, shade[1] / 255, shade[2] / 255, EDGE_SHADE);
      ctx.kit.blend('mix');
      ctx.kit.fullscreen();
    },
  });
})();
