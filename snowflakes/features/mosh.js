'use strict';
// Reels, and datamoshing. Two features that share the same waves.
//
// A WAVE is a reel (a tile of reels.js) coming in over a patch of the surface
// the way a wave runs up a beach, and drawing back the way it came. Up to
// three are in at a time. What a wave does is up to the two features:
//
// 'reels' (key E): the reel's COLOURS go into the grain of the sea floor.
//   Where it is in, over water, the static is seeded in its colours (that is
//   in render.js: reelAt and the static's shader). The rock and its
//   snowflakes are left alone.
//
// 'mosh' (key X): DATAMOSHING proper. In a compressed video most frames are
//   not pictures: they only say how blocks of the last picture should move.
//   Datamoshing is what happens when the full picture that should have come
//   at a cut is dropped: the old scene stays on screen and is pushed about by
//   the new scene's motion, so the structures of one mesh into the other.
//   Here the old scene is the world itself and the new scene is the reel:
//     - where a wave is in, the picture on screen STOPS BEING REFRESHED. What
//       was there (rock, snowflakes, blooms, sea) is held;
//     - the held picture is MOVED each frame, block by block, by motion
//       vectors: the reel's own motion (it is bent by swells, so it has
//       some), a steady push along the reel's contours so that its shapes
//       are pressed into the rock, and the world's real motion underneath
//       (blooms spreading, the camera floating), over-applied the way a
//       repeated frame "blooms";
//     - the reel is never drawn. Only a trickle of its colour gets in where
//       it differs, as a codec's corrections would, already being dragged;
//     - when the wave draws back the picture is refreshed again and the
//       world comes back through;
//     - only the SEA FLOOR is moshed. On the rock the picture keeps
//       refreshing as usual, so the rock stays as it is.
//   This works on the finished frame, last of all, because that is what
//   datamoshing is: the screen itself failing to update.
//
// Tunables:
//   WAVE     seconds one wave takes to come in and go out again, least and most
//   EVERY    seconds between one wave starting and the next, least and most (when there is room for another)
//   SIZE     a reel's height as a share of the view's, least and most
//   BLOCK    the size of a block, CSS px; BLOCKY: how far each block moves as one piece (0: smoothly, 1: wholly)
//   STALE    the share of the held picture kept each frame at the height of a wave (the rest is refreshed)
//   GAIN     how many times over the world's own motion is applied to the held picture
//   REEL     how strongly the reel's own motion moves it; CARVE: the steady push along the reel's contours, px a frame
//   TRICKLE  how much of the reel's colour gets in each frame
//   BLEED    how strongly the world's changes of colour bleed into the held picture

(() => {
  const WAVE = [11, 18], EVERY = [1.5, 4], SIZE = [0.6, 1.15];
  const BLOCK = 12, BLOCKY = 0.6, STALE = 0.994, GAIN = 5, REEL = 0.7, CARVE = 140, TRICKLE = 0.012, BLEED = 1.2;

  let waves = [], next = 0, ready = false, ticked = -1;
  const spot = [0, 0];

  // Which reels are in, and where each is on screen now. (Run once a frame by whichever of the two features is on.)
  function tick(ctx) {
    if (ticked === ctx.frame) return;
    ticked = ctx.frame;
    const R = ctx.kit.reels;
    if (ready && waves.length < R.WAVES && ctx.seconds >= next) {
      next = ctx.seconds + EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]);
      // a patch of the surface, in or partly in the view (spacings)
      const tall = (SIZE[0] + (SIZE[1] - SIZE[0]) * Math.random()) * ctx.view[1], wide = tall * REELS.tile[0] / REELS.tile[1] * 1.3;
      ctx.toWorld(Math.random() * ctx.W, Math.random() * ctx.H, spot);
      const k = (Math.random() * REELS.count) | 0, way = Math.random() * 6.283;
      waves.push({ x: spot[0] - wide / 2, y: spot[1] - tall / 2, w: wide, h: tall, col: k % REELS.cols, row: (k / REELS.cols) | 0,
                   began: ctx.seconds, lasts: WAVE[0] + (WAVE[1] - WAVE[0]) * Math.random(), dx: Math.cos(way), dy: Math.sin(way), own: Math.random() * 6.283 });
    }
    waves = waves.filter(wave => ctx.seconds - wave.began < wave.lasts);
    waves.forEach((wave, k) => {
      const through = (ctx.seconds - wave.began) / wave.lasts;        // 0..1: in, then out the way it came
      ctx.toScreen(wave.x, wave.y, spot);                             // its top-left corner, CSS px
      R.patches.set([spot[0] * ctx.dpr, ctx.fh - (spot[1] + wave.h * ctx.unit) * ctx.dpr, wave.w * ctx.unitPx, wave.h * ctx.unitPx], k * 4);
      R.tiles.set([wave.col / REELS.cols, wave.row / REELS.rows, 1 / REELS.cols, 1 / REELS.rows], k * 4);
      R.fronts.set([wave.dx, wave.dy, -1.5 + 3.3 * Math.pow(Math.sin(Math.PI * through), 0.8), wave.own], k * 4);
    });
    R.live = waves.length;
    R.n = World.isOn('reels') ? waves.length : 0;
  }
  const clear = ctx => { waves = []; ctx.kit.reels.n = ctx.kit.reels.live = 0; };

  World.add({
    id: 'reels', name: 'Reels: their colours in the grain', stage: 'ground', order: 5, key: 'e',
    init(ctx) {
      const gl = ctx.gl, image = new Image();
      image.onload = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ctx.kit.reels.tex = tex; ready = true;
      };
      image.src = REELS.src;
      World.onChange(() => { if (!World.isOn('reels') && !World.isOn('mosh')) clear(ctx); else ctx.kit.reels.n = World.isOn('reels') ? waves.length : 0; });
    },
    bind(sim, ctx) { clear(ctx); next = ctx.seconds + 2; },
    frame(dt, ctx) { tick(ctx); },
  });

  // ---- the datamosh
  let rock = null, step = null, lay = null, copies = [], held = [], w = 0, h = 0, cur = 0, at = 0, primed = false, unitPx = 0, rate = 1;
  const last = [0, 0];

  function texture(gl, alpha, filter) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, alpha ? gl.RGBA8 : gl.RGB8, w, h, 0, alpha ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function size(ctx) {
    const gl = ctx.gl;
    if (w === ctx.fw && h === ctx.fh) return;
    w = ctx.fw; h = ctx.fh;
    for (const t of copies) gl.deleteTexture(t);
    for (const m of held) { gl.deleteTexture(m.tex); gl.deleteFramebuffer(m.fbo); }
    copies = [0, 1].map(() => texture(gl, false, gl.LINEAR_MIPMAP_LINEAR));
    held = [0, 1].map(() => {
      const tex = texture(gl, true, gl.NEAREST), fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    primed = false;
  }

  World.add({
    id: 'mosh', name: 'Datamosh: the picture held and dragged', stage: 'over', order: 90, key: 'x',

    init(ctx) {
      const R = ctx.kit.reels;
      step = ctx.kit.program(ctx.kit.FULLSCREEN, `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uNow, uPrev, uHeld;      // the world's picture this frame and last; the picture held on screen
    uniform ivec2 uSize, uPan;                 // uPan: how far the whole picture slid since the last frame, px
    uniform float uTime, uBlock, uRate, uUnitPx;
    uniform uint uFrame;
    uniform sampler2D uRock;                   // where the rock is, over the whole surface (1: rock, 0: sea floor)
    uniform vec2 uOrigin, uWorld;              // the screen's top-left corner on the surface, and the surface's size, spacings
    out vec4 colour;
    ${ctx.kit.GLSL.PCG}
    ${R.GLSL}
    float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    // how the world itself moved at uv since the last frame, px: its brightness changed by so much, and brightness slopes this way
    vec2 worldMoved(vec2 uv, vec2 one, float lod) {
      float l = lum(textureLod(uNow, uv, lod).rgb), was = lum(textureLod(uPrev, uv, lod).rgb);
      vec2 slope = 0.5 * vec2(lum(textureLod(uNow, uv + vec2(one.x, 0.0), lod).rgb) - lum(textureLod(uNow, uv - vec2(one.x, 0.0), lod).rgb),
                              lum(textureLod(uNow, uv + vec2(0.0, one.y), lod).rgb) - lum(textureLod(uNow, uv - vec2(0.0, one.y), lod).rgb));
      return -(l - was) * slope / (dot(slope, slope) + 0.006) * uBlock;
    }
    void main() {
      vec2 f = gl_FragCoord.xy, size = vec2(uSize), blk = floor(f / uBlock);
      vec3 now = texelFetch(uNow, ivec2(f), 0).rgb;
      // the waves here: how far the picture is held, the reel's motion, and its colour
      float clear = 1.0, weight = 0.0;
      vec2 mv = vec2(0.0);
      vec3 reel = vec3(0.0);
      for (int k = 0; k < ${R.WAVES}; k++) {
        if (k >= uReelN) break;
        vec2 t;
        float show = reelShow(k, f, uTime, t) / ${R.PEAK.toFixed(2)};
        if (show < 0.004) continue;
        clear *= 1.0 - show; weight += show;
        vec3 c = reelColour(k, t, uTime);
        reel += show * c;
        // the reel's motion vectors: how its brightness here changed in the last quarter second, and which way it slopes
        const float e = 0.012;
        float l = lum(c), was = lum(reelColour(k, t, uTime - 0.25));
        vec2 slope = vec2(lum(reelColour(k, t + vec2(e, 0.0), uTime)) - lum(reelColour(k, t - vec2(e, 0.0), uTime)),
                          lum(reelColour(k, t + vec2(0.0, e), uTime)) - lum(reelColour(k, t - vec2(0.0, e), uTime))) / (2.0 * e) / uStamp[k].zw;
        // moved by that; and pushed steadily up the reel's slopes, so its contours are pressed into what is held
        mv += show * (-(l - was) * slope / (dot(slope, slope) + 0.000004) * ${REEL.toFixed(2)} + slope * ${CARVE.toFixed(1)});
      }
      float m = smoothstep(0.0, 0.6, 1.0 - clear);
      // only the sea floor is moshed: the rock keeps refreshing as usual
      vec2 place = uOrigin + vec2(f.x, size.y - f.y) / uUnitPx;
      m *= 1.0 - smoothstep(0.03, 0.45, texture(uRock, place / uWorld).r);
      if (m <= 0.0) { colour = vec4(now, 0.0); return; }              // no wave: the picture is refreshed as usual
      // the world's own motion, over-applied; each block partly moves as one piece
      vec2 one = uBlock / size;
      float lod = log2(uBlock);
      mv += ${GAIN.toFixed(1)} * mix(worldMoved(f / size, one, lod), worldMoved((blk + 0.5) * one, one, lod), ${BLOCKY.toFixed(2)});
      mv = clamp(mv * uRate, -uBlock, uBlock);
      // whole pixels only, so the grain stays grain: a block takes the odd extra pixel for the fraction
      uvec3 hb = pcg(uvec3(uvec2(blk), uFrame));
      ivec2 by = ivec2(floor(mv + vec2(hb.xy) / 4294967296.0));
      vec4 was = texelFetch(uHeld, clamp(ivec2(f) - by - uPan, ivec2(0), uSize - 1), 0);
      // the corrections that still get through: the world's changes of colour, and a trickle of the reel
      vec3 moved = clamp(was.rgb + (textureLod(uNow, f / size, 3.0).rgb - textureLod(uPrev, f / size, 3.0).rgb) * ${BLEED.toFixed(2)}, 0.0, 1.0);
      moved = mix(moved, reel / weight, min(1.0, ${TRICKLE.toFixed(4)} * uRate * m));
      // held, except for the share that is refreshed
      colour = vec4(mix(now, moved, m * pow(${STALE.toFixed(4)}, uRate)), m);
    }`);
      lay = ctx.kit.program(ctx.kit.FULLSCREEN, `#version 300 es
    precision highp float;
    uniform sampler2D uHeld;
    out vec4 colour;
    void main() {
      vec4 held = texelFetch(uHeld, ivec2(gl_FragCoord.xy), 0);
      colour = vec4(held.rgb, smoothstep(0.0, 0.1, held.a));
    }`);
      World.onChange(() => { if (!World.isOn('mosh')) primed = false; });      // switched off: nothing held
    },

    // Where the rock is: the vessel's fertile ground, one value to a heat cell, wrapping round as the vessel does.
    bind(sim, ctx) {
      const gl = ctx.gl, data = new Uint8Array(sim.gw * sim.gh);
      if (sim.terrain) for (let gy = 0, c = 0; gy < sim.gh; gy++) for (let gx = 0; gx < sim.gw; gx++) data[c++] = 255 * sim.fertile((gx + 0.5) * Sim.CELL, (gy + 0.5) * Sim.CELL);
      if (!rock) rock = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, rock);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, sim.gw, sim.gh, 0, gl.RED, gl.UNSIGNED_BYTE, data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      primed = false;
    },

    frame(dt, ctx) { tick(ctx); rate = Math.min(3, dt * 60); },

    draw(ctx) {
      const gl = ctx.gl, R = ctx.kit.reels;
      size(ctx);
      // how far the whole picture slid since the last frame; after a zoom or a jump, nothing is held
      let panX = -Math.round((ctx.origin[0] - last[0]) * ctx.unitPx), panY = Math.round((ctx.origin[1] - last[1]) * ctx.unitPx);
      if (unitPx !== ctx.unitPx || Math.abs(panX) > 300 || Math.abs(panY) > 300) primed = false;
      last[0] = ctx.origin[0]; last[1] = ctx.origin[1]; unitPx = ctx.unitPx;

      // the world's picture this frame, and its averages over blocks
      cur = 1 - cur;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, copies[cur]);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (!R.live && !primed) return;                                  // no wave, nothing held: nothing to do

      if (!ctx.paused) {
        const u = step.uniforms;
        gl.bindFramebuffer(gl.FRAMEBUFFER, held[1 - at].fbo);
        gl.useProgram(step.prog);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, copies[1 - cur]);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, held[at].tex);
        gl.uniform1i(u.uNow, 0); gl.uniform1i(u.uPrev, 1); gl.uniform1i(u.uHeld, 2);
        gl.uniform2i(u.uSize, w, h); gl.uniform2i(u.uPan, panX, panY);
        gl.uniform1f(u.uTime, ctx.seconds); gl.uniform1f(u.uBlock, BLOCK * ctx.dpr); gl.uniform1f(u.uRate, rate);
        gl.uniform1ui(u.uFrame, ctx.frame);
        gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, rock);
        gl.uniform1i(u.uRock, 5); gl.uniform1f(u.uUnitPx, ctx.unitPx);
        gl.uniform2f(u.uOrigin, ctx.origin[0], ctx.origin[1]); gl.uniform2f(u.uWorld, ctx.sim.width, ctx.sim.height);
        R.give(gl, u, primed ? R.live : 0);                            // the first frame only takes the picture as it is
        ctx.kit.blend('replace');
        ctx.kit.fullscreen();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        at = 1 - at;
        primed = R.live > 0;
      }
      // what is held, over the world
      gl.useProgram(lay.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, held[at].tex);
      gl.uniform1i(lay.uniforms.uHeld, 0);
      ctx.kit.blend('mix');
      ctx.kit.fullscreen();
    },
  });
})();
