'use strict';
// Datamoshing, done IN the world, not over it. A reel is never drawn as a
// picture on top. Where one is in:
//
//   - the static is seeded in the reel's colours, but far less often than
//     usual, as if the frames that should refresh it were lost; in between,
//     its grains are stolen from further away and mostly from one side, so
//     the reel is dragged and smeared through the water by the static's own
//     churn;
//   - the snowflakes' own grains take the reel's colours, each snowflake
//     mostly the one colour at its middle, so on the rock the reel breaks up
//     into snowflakes, and keeps their shadows, relief and light.
//
// A reel comes in over a patch of the surface the way a wave runs up a beach,
// and draws back the way it came; it is bent by slow swells; and it belongs
// to the surface, so it floats past with it and zooms with it. Blooms go on
// over it. All of that is in render.js (reelAt, and the two shaders); this
// file only decides which reels are in, where, and how far up their waves
// are, and hands that to ctx.kit.reels. Key X.
//
// The reels are the tiles of reels.js (cut out of a screen recording of a grid
// of reels by tools/extract_reels.py).
//
// Tunables (the rest are in render.js: REEL_PEAK, REEL_BEND):
//   WAVE     seconds one wave takes to come in and go out again, least and most
//   EVERY    seconds between one wave starting and the next, least and most (when there is room for another)
//   SIZE     a reel's height as a share of the view's, least and most

(() => {
  const WAVE = [11, 18], EVERY = [1.5, 4], SIZE = [0.6, 1.15];

  let waves = [], next = 0, ready = false;
  const spot = [0, 0];

  World.add({
    id: 'mosh', name: 'Datamosh: reels in the grain', stage: 'ground', order: 5, key: 'x',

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
      World.onChange(() => { if (!World.isOn('mosh')) { waves = []; ctx.kit.reels.n = 0; } });   // switched off: none are in
    },

    bind(sim, ctx) { waves = []; ctx.kit.reels.n = 0; next = ctx.seconds + 2; },

    // Which reels are in, and where each is on screen now.
    frame(dt, ctx) {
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
      R.n = waves.length;
    },
  });
})();
