'use strict';
// Datamoshing. Reels are cut into the picture and never shown straight: each
// arrives in blocks, some of them out of place, and from then on its pixels
// are not redrawn but DRAGGED, block by block, by whatever the world under it
// is doing — the way a video codec smears one clip across the next when the
// frame that should have replaced it is lost. Blooms spreading, the rock
// reacting and the camera floating all pull the reel about; the world's own
// changes of colour bleed into it; and it slowly wears away.
//
// The reels are the tiles of reels.js (cut out of a screen recording of a grid
// of reels by tools/extract_reels.py). Key X.
//
// How: last in the 'over' stage, the frame so far is copied into a texture
// (this frame's and the last one's are kept, with their averages over
// blocks). A buffer the size of the screen holds the moshed picture and how
// much of it is left at each pixel. Each frame every block works out how the
// world moved under it (from how its brightness changed and which way
// brightness slopes), every pixel of the buffer is fetched from where that
// says it was, and the buffer is laid over the world.
//
// Tunables:
//   BLOCK    the size of a block, CSS px
//   GAIN     how much further the reel is dragged than the world really moved
//   FLOW     a slow drift every block has of its own, px a frame, so a reel melts even over still water
//   BLEED    how strongly the world's changes of colour bleed into the reel
//   LINGER   seconds for a reel to wear away to about a third
//   MIX      how much of the world a fresh reel hides, 0..1
//   EVERY    seconds between one reel being cut in and the next, least and most
//   SIZE     a reel's height as a share of the screen's, least and most
//   ARRIVE   seconds its blocks take to arrive
//   SCRAMBLE the share of its blocks that land from the wrong part of the reel, and how wrong (share of its size)

(() => {
  const BLOCK = 16, GAIN = 5, FLOW = 0.6, BLEED = 1.6, LINGER = 14, MIX = 0.92;
  const EVERY = [3, 7], SIZE = [0.55, 1.1], ARRIVE = 0.8, SCRAMBLE = [0.45, 0.14];

  let step = null, lay = null, copies = [], mosh = [], reels = null, ready = false;
  let w = 0, h = 0, cur = 0, at = 0, primed = false, unitPx = 0, keep = 1;
  let stamp = null, next = 0;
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
    stamp = null; primed = false;
  }

  function size(ctx) {
    const gl = ctx.gl;
    if (w === ctx.fw && h === ctx.fh) return;
    w = ctx.fw; h = ctx.fh;
    for (const t of copies) gl.deleteTexture(t);
    for (const m of mosh) { gl.deleteTexture(m.tex); gl.deleteFramebuffer(m.fbo); }
    copies = [0, 1].map(() => texture(gl, gl.RGB8, gl.LINEAR_MIPMAP_LINEAR));
    mosh = [0, 1].map(() => {
      const tex = texture(gl, gl.RGBA8, gl.NEAREST), fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    });
    wipe(gl);
  }

  World.add({
    id: 'mosh', name: 'Datamosh: reels dragged through the picture', stage: 'over', order: 90, key: 'x',

    init(ctx) {
      const gl = ctx.gl, PCG = ctx.kit.GLSL.PCG;
      step = ctx.kit.program(ctx.kit.FULLSCREEN, `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uNow, uPrev, uMosh, uReels;
    uniform ivec2 uSize;
    uniform vec2 uPan;          // how far the whole picture slid since the last frame, px
    uniform float uTime, uKeep, uBlock, uFlow;
    uniform vec4 uStamp;        // the reel being cut in: where on screen (x, y, width, height in px; width 0: none)
    uniform vec4 uTile;         // and where it is in the picture of reels (corner and size)
    uniform vec2 uArrive;       // the share of its blocks that had arrived by the last frame, and by this one
    out vec4 colour;
    ${PCG}
    float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec2 f = gl_FragCoord.xy, size = vec2(uSize);
      vec2 blk = floor(f / uBlock), mid = (blk + 0.5) * uBlock / size, one = uBlock / size;
      float lod = log2(uBlock);
      // how the world is moving under this block: its brightness changed by so much, and brightness slopes this way
      float l = lum(textureLod(uNow, mid, lod).rgb), was = lum(textureLod(uPrev, mid, lod).rgb);
      vec2 slope = 0.5 * vec2(lum(textureLod(uNow, mid + vec2(one.x, 0.0), lod).rgb) - lum(textureLod(uNow, mid - vec2(one.x, 0.0), lod).rgb),
                              lum(textureLod(uNow, mid + vec2(0.0, one.y), lod).rgb) - lum(textureLod(uNow, mid - vec2(0.0, one.y), lod).rgb));
      vec2 mv = clamp(-(l - was) * slope / (dot(slope, slope) + 0.006) * uBlock * ${GAIN.toFixed(1)}, -uBlock, uBlock);
      // a slow drift of the block's own, and now and then a lurch
      uvec3 hb = pcg(uvec3(uvec2(blk), uint(uTime * 1.5)));
      mv += uFlow * vec2(sin(blk.y * 0.37 + uTime * 0.7) + sin(blk.x * 0.21 - uTime * 0.45), cos(blk.x * 0.31 + uTime * 0.6) + sin(blk.y * 0.17 + uTime * 0.5));
      mv += uFlow * 6.0 * (vec2(hb.xy) / 4294967296.0 - 0.5) * step(0.94, float(hb.z) / 4294967296.0);
      // fetch this pixel from where that says it was (and the whole picture may have slid)
      vec4 m = texelFetch(uMosh, clamp(ivec2(f - mv - uPan), ivec2(0), uSize - 1), 0);
      // the world's own changes bleed into it, and it wears away
      vec3 change = textureLod(uNow, f / size, 3.0).rgb - textureLod(uPrev, f / size, 3.0).rgb;
      m.rgb = clamp(m.rgb + change * ${BLEED.toFixed(2)} * m.a, 0.0, 1.0);
      m.a *= uKeep;
      // a reel being cut in: block by block, and a share of the blocks from the wrong part of it
      if (uStamp.z > 0.0) {
        vec2 t = (f - uStamp.xy) / uStamp.zw;
        if (t.x > 0.0 && t.y > 0.0 && t.x < 1.0 && t.y < 1.0) {
          uvec3 hs = pcg(uvec3(uvec2(blk), 77u));
          float when = float(hs.x) / 4294967296.0;
          if (when >= uArrive.x && when < uArrive.y) {
            vec2 wrong = (vec2(hs.yz) / 4294967296.0 - 0.5) * ${(2 * SCRAMBLE[1]).toFixed(3)} * step(${(1 - SCRAMBLE[0]).toFixed(2)}, fract(when * 7.0));
            vec2 src = clamp(t + wrong, 0.004, 0.996);
            m = vec4(texture(uReels, uTile.xy + vec2(src.x, 1.0 - src.y) * uTile.zw).rgb, 1.0);
          }
        }
      }
      colour = m;
    }`);
      lay = ctx.kit.program(ctx.kit.FULLSCREEN, `#version 300 es
    precision highp float;
    uniform sampler2D uMosh;
    out vec4 colour;
    void main() {
      vec4 m = texelFetch(uMosh, ivec2(gl_FragCoord.xy), 0);
      colour = vec4(m.rgb, smoothstep(0.03, 0.55, m.a) * ${MIX.toFixed(2)});
    }`);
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

    // What changed since the last frame: how far the picture slid, how much of the reel is kept, whether a new reel is due.
    frame(dt, ctx) {
      keep = Math.exp(-dt / LINGER);
      if (ready && !stamp && ctx.seconds >= next) {
        const tall = (SIZE[0] + (SIZE[1] - SIZE[0]) * Math.random()) * ctx.fh, wide = tall * REELS.tile[0] / REELS.tile[1];
        const k = (Math.random() * REELS.count) | 0;
        stamp = { x: -0.25 * wide + Math.random() * (ctx.fw - 0.5 * wide), y: -0.2 * tall + Math.random() * (ctx.fh - 0.6 * tall), w: wide, h: tall,
                  col: k % REELS.cols, row: (k / REELS.cols) | 0, began: ctx.seconds, had: 0 };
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
        gl.uniform1f(u.uBlock, BLOCK * ctx.dpr); gl.uniform1f(u.uFlow, FLOW * ctx.dpr);
        if (stamp && ready) {
          const has = Math.min(1, (ctx.seconds - stamp.began) / ARRIVE);
          stamp.x += pan[0]; stamp.y += pan[1];                       // it stays with the surface while it arrives
          gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, reels);
          gl.uniform4f(u.uStamp, stamp.x, stamp.y, stamp.w, stamp.h);
          gl.uniform4f(u.uTile, stamp.col / REELS.cols, stamp.row / REELS.rows, 1 / REELS.cols, 1 / REELS.rows);
          gl.uniform2f(u.uArrive, stamp.had, has + (has >= 1 ? 0.01 : 0));
          stamp.had = has;
          if (has >= 1) { stamp = null; next = ctx.seconds + EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]); }
        } else gl.uniform4f(u.uStamp, 0, 0, 0, 0);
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
