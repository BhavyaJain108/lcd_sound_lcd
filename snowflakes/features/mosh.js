'use strict';
// Datamoshing, in waves. A reel comes in over part of the picture the way a
// wave runs up a beach and draws back: a soft, wavering front washes across
// its patch, the reel shows through faintly behind it, and then the front
// retreats the way it came and the reel goes with it. It is never shown
// straight: it is seen as if through moving water, bent by slow swells, and
// while it is there its pixels are DRAGGED by whatever the world under it is
// doing (blooms spreading, the rock reacting, the camera floating), the way a
// video codec smears one clip across the next. The world's own changes of
// colour bleed into it. There are no blocks: the dragging is smooth.
//
// The reels are the tiles of reels.js (cut out of a screen recording of a grid
// of reels by tools/extract_reels.py). Key X.
//
// How: last in the 'over' stage, the frame so far is copied into a texture
// (this frame's and the last one's are kept, with their averages over small
// areas). A buffer the size of the screen holds the moshed picture and how
// much of it shows at each pixel. Each frame, every pixel works out how the
// world moved under it (from how the brightness there changed and which way
// brightness slopes), the buffer is fetched from where that says it was, the
// reel is fed in a little behind the wave's front, and the buffer is laid
// over the world.
//
// Tunables:
//   PEAK     the most of the world a reel hides, at the height of its wave, 0..1
//   WAVE     seconds one wave takes to come in and go out again, least and most
//   WAVES    how many waves can be in at once
//   EVERY    seconds between one wave starting and the next, least and most (when there is room for another)
//   SIZE     a reel's height as a share of the screen's, least and most
//   BEND     how far the reel is bent out of shape, as a share of its size
//   FEED     how quickly the reel shows through behind the front (share per frame)
//   AREA     the size of the areas the world's motion is measured over, CSS px
//   GAIN     how much further the reel is dragged than the world really moved
//   FLOW     a slow drift of its own, px a frame, so a reel moves even over still water
//   BLEED    how strongly the world's changes of colour bleed into the reel
//   LINGER   seconds for what is left behind a wave to fade to about a third

(() => {
  const PEAK = 0.78, WAVE = [10, 16], EVERY = [1.5, 4], SIZE = [0.6, 1.15], BEND = 0.08, FEED = 0.035;
  const AREA = 16, GAIN = 8, FLOW = 1.1, BLEED = 1.6, LINGER = 9, WAVES = 3;

  let step = null, lay = null, copies = [], mosh = [], reels = null, ready = false;
  let w = 0, h = 0, cur = 0, at = 0, primed = false, unitPx = 0, keep = 1;
  let stamps = [], next = 0;
  const patches = new Float32Array(WAVES * 4), tiles = new Float32Array(WAVES * 4), fronts = new Float32Array(WAVES * 4);
  const last = [0, 0], pan = [0, 0];

  function texture(gl, format, filter) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (format) gl.texImage2D(gl.TEXTURE_2D, 0, format === gl.RGB8 ? gl.RGB8 : gl.RGBA8, w, h, 0, format === gl.RGB8 ? gl.RGB : gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  // forget everything moshed so far
  function wipe(gl) {
    for (const m of mosh) { gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    stamps = []; primed = false;
  }

  function size(ctx) {
    const gl = ctx.gl;
    if (w === ctx.fw && h === ctx.fh) return;
    w = ctx.fw; h = ctx.fh;
    for (const t of copies) gl.deleteTexture(t);
    for (const m of mosh) { gl.deleteTexture(m.tex); gl.deleteFramebuffer(m.fbo); }
    copies = [0, 1].map(() => texture(gl, gl.RGB8, gl.LINEAR_MIPMAP_LINEAR));
    mosh = [0, 1].map(() => {
      const tex = texture(gl, gl.RGBA8, gl.LINEAR), fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    });
    wipe(gl);
  }

  World.add({
    id: 'mosh', name: 'Datamosh: reels dragged through the picture', stage: 'over', order: 90, key: 'x',

    init(ctx) {
      const gl = ctx.gl;
      step = ctx.kit.program(ctx.kit.FULLSCREEN, `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uNow, uPrev, uMosh, uReels;
    uniform ivec2 uSize;
    uniform vec2 uPan;          // how far the whole picture slid since the last frame, px
    uniform float uTime, uKeep, uArea, uFlow;
    // up to ${WAVES} waves at once. For each:
    uniform vec4 uStamp[${WAVES}];     // the reel's patch on screen: x, y, width, height in px (width 0: none)
    uniform vec4 uTile[${WAVES}];      // where the reel is in the picture of reels (corner and size)
    uniform vec4 uWave[${WAVES}];      // which way the wave runs (x, y); how far up its patch the front is, -1.5 (out) .. 1.5 (right over); its own number
    out vec4 colour;
    float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec2 f = gl_FragCoord.xy, size = vec2(uSize), uv = f / size, one = uArea / size;
      float lod = log2(uArea);
      // how the world is moving here: its brightness changed by so much, and brightness slopes this way
      float l = lum(textureLod(uNow, uv, lod).rgb), was = lum(textureLod(uPrev, uv, lod).rgb);
      vec2 slope = 0.5 * vec2(lum(textureLod(uNow, uv + vec2(one.x, 0.0), lod).rgb) - lum(textureLod(uNow, uv - vec2(one.x, 0.0), lod).rgb),
                              lum(textureLod(uNow, uv + vec2(0.0, one.y), lod).rgb) - lum(textureLod(uNow, uv - vec2(0.0, one.y), lod).rgb));
      vec2 mv = clamp(-(l - was) * slope / (dot(slope, slope) + 0.006) * uArea * ${GAIN.toFixed(1)}, -uArea, uArea);
      // and a slow, smooth drift of its own
      vec2 g = f / uArea;
      mv += uFlow * vec2(sin(g.y * 0.37 + uTime * 0.7) + sin(g.x * 0.21 - uTime * 0.45), cos(g.x * 0.31 + uTime * 0.6) + sin(g.y * 0.17 + uTime * 0.5));
      // fetch this pixel from where that says it was (and the whole picture may have slid)
      vec4 m = texture(uMosh, (f - mv - uPan) / size);
      // the world's own changes bleed into it, and what a wave left behind fades
      vec3 change = textureLod(uNow, uv, 3.0).rgb - textureLod(uPrev, uv, 3.0).rgb;
      m.rgb = clamp(m.rgb + change * ${BLEED.toFixed(2)} * m.a, 0.0, 1.0);
      float left = m.a * uKeep;
      // where nothing is left the buffer takes the world's own colour, so that what is dragged in from there is never dark
      if (left < 0.012) m.rgb = textureLod(uNow, uv, 2.0).rgb;
      // the wave
      for (int k = 0; k < ${WAVES}; k++) {
        vec4 uS = uStamp[k], uT = uTile[k], uW = uWave[k];
        if (uS.z <= 0.0) continue;
        vec2 t = (f - uS.xy) / uS.zw;                       // 0..1 across the patch
        if (t.x > -0.2 && t.y > -0.2 && t.x < 1.2 && t.y < 1.2) {
          vec2 c = t * 2.0 - 1.0;
          // how far up the beach this spot is, with a front that wavers along its length and with time
          float along = dot(c, uW.xy), across = dot(c, vec2(-uW.y, uW.x));
          float up = along + 0.22 * sin(across * 3.1 + uTime * 0.9 + uW.w) + 0.1 * sin(across * 7.3 - uTime * 1.6) + 0.06 * sin(along * 9.0 + uTime * 2.1);
          float wet = 1.0 - smoothstep(uW.z - 0.55, uW.z, up);  // behind the front
          // the patch has no edge: it thins away towards its sides, unevenly
          float rim = length(c * vec2(1.0, 0.9)) + 0.12 * sin(atan(c.y, c.x) * 3.0 + uW.w + uTime * 0.3);
          float show = wet * (1.0 - smoothstep(0.55, 1.05, rim)) * ${PEAK.toFixed(2)};
          // the reel, seen through moving water: bent by slow swells
          vec2 bent = t + ${BEND.toFixed(3)} * vec2(sin(t.y * 5.3 + uTime * 0.8 + uW.w) + 0.5 * sin(t.y * 11.0 - uTime * 1.3),
                                                 sin(t.x * 4.7 - uTime * 0.7) + 0.5 * sin(t.x * 9.0 + uTime * 1.1 + uW.w));
          vec3 reel = texture(uReels, uT.xy + clamp(vec2(bent.x, 1.0 - bent.y), 0.01, 0.99) * uT.zw).rgb;
          // it shows through a little more each frame while this spot is wet, and goes as the front draws back
          m.rgb = mix(m.rgb, reel, min(1.0, ${FEED.toFixed(3)} * smoothstep(0.0, 0.2, show) + step(left, 0.012) * step(0.02, show)));
          left = show > left ? mix(left, show, 0.06) : mix(left, max(show, left * uKeep), 0.5);
          if (wet < 0.999) left = min(left, max(show, left - 0.012));  // ahead of the front, or as it leaves: it drains
        }
      }
      colour = vec4(m.rgb, left);
    }`);
      lay = ctx.kit.program(ctx.kit.FULLSCREEN, `#version 300 es
    precision highp float;
    uniform sampler2D uMosh;
    out vec4 colour;
    void main() { colour = texelFetch(uMosh, ivec2(gl_FragCoord.xy), 0); }`);
      // the picture of reels
      const image = new Image();
      image.onload = () => {
        reels = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, reels);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ready = true;
      };
      image.src = REELS.src;
      World.onChange(() => { if (!World.isOn('mosh') && mosh.length) wipe(gl); });     // switched off: nothing kept
    },

    bind(sim, ctx) { if (mosh.length) wipe(ctx.gl); next = ctx.seconds + 2; },

    // How much of what a wave left behind is kept this frame, and whether a new wave is due.
    frame(dt, ctx) {
      keep = Math.exp(-dt / LINGER);
      if (ready && stamps.length < WAVES && ctx.seconds >= next) {
        next = ctx.seconds + EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]);
        const tall = (SIZE[0] + (SIZE[1] - SIZE[0]) * Math.random()) * ctx.fh, wide = tall * REELS.tile[0] / REELS.tile[1] * 1.3;
        const k = (Math.random() * REELS.count) | 0, way = Math.random() * 6.283;
        stamps.push({ x: -0.25 * wide + Math.random() * (ctx.fw - 0.5 * wide), y: -0.25 * tall + Math.random() * (ctx.fh - 0.5 * tall), w: wide, h: tall,
                  col: k % REELS.cols, row: (k / REELS.cols) | 0, began: ctx.seconds, lasts: WAVE[0] + (WAVE[1] - WAVE[0]) * Math.random(),
                  dx: Math.cos(way), dy: Math.sin(way), own: Math.random() * 6.283 });
      }
    },

    draw(ctx) {
      const gl = ctx.gl;
      size(ctx);
      // how far the whole picture slid since the last frame; a zoom, or a jump, and everything moshed is forgotten
      pan[0] = -(ctx.origin[0] - last[0]) * ctx.unitPx; pan[1] = (ctx.origin[1] - last[1]) * ctx.unitPx;
      if (unitPx !== ctx.unitPx || Math.abs(pan[0]) > 300 || Math.abs(pan[1]) > 300) { if (primed) wipe(gl); pan[0] = pan[1] = 0; }
      last[0] = ctx.origin[0]; last[1] = ctx.origin[1]; unitPx = ctx.unitPx;

      // the frame so far, and its averages over blocks
      cur = 1 - cur;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, copies[cur]);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
      gl.generateMipmap(gl.TEXTURE_2D);

      if (primed && !ctx.paused) {
        const u = step.uniforms;
        gl.bindFramebuffer(gl.FRAMEBUFFER, mosh[1 - at].fbo);
        gl.useProgram(step.prog);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, copies[1 - cur]);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mosh[at].tex);
        gl.uniform1i(u.uNow, 0); gl.uniform1i(u.uPrev, 1); gl.uniform1i(u.uMosh, 2); gl.uniform1i(u.uReels, 3);
        gl.uniform2i(u.uSize, w, h);
        gl.uniform2f(u.uPan, pan[0], pan[1]);
        gl.uniform1f(u.uTime, ctx.seconds); gl.uniform1f(u.uKeep, keep);
        gl.uniform1f(u.uArea, AREA * ctx.dpr); gl.uniform1f(u.uFlow, FLOW * ctx.dpr);
        patches.fill(0);
        stamps = stamps.filter(st => ctx.seconds - st.began < st.lasts);
        stamps.forEach((st, k) => {
          const through = (ctx.seconds - st.began) / st.lasts;            // 0..1 through the wave: in, then out the way it came
          st.x += pan[0]; st.y += pan[1];                                 // it stays with the surface
          patches.set([st.x, st.y, st.w, st.h], k * 4);
          tiles.set([st.col / REELS.cols, st.row / REELS.rows, 1 / REELS.cols, 1 / REELS.rows], k * 4);
          fronts.set([st.dx, st.dy, -1.5 + 3.3 * Math.pow(Math.sin(Math.PI * through), 0.8), st.own], k * 4);
        });
        if (ready) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, reels); }
        gl.uniform4fv(u.uStamp, patches); gl.uniform4fv(u.uTile, tiles); gl.uniform4fv(u.uWave, fronts);
        ctx.kit.blend('replace');
        ctx.kit.fullscreen();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        at = 1 - at;
      }
      primed = true;

      // the moshed picture, over the world
      gl.useProgram(lay.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mosh[at].tex);
      gl.uniform1i(lay.uniforms.uMosh, 0);
      ctx.kit.blend('mix');
      ctx.kit.fullscreen();
    },
  });
})();
