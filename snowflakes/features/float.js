'use strict';
// The camera floats. It heads the way it was last told to (ctx.camera.course:
// the arrow keys set it), on a course that sways a little either side, at the
// same pace across the screen whatever the zoom. It only asks for the drift:
// main.js eases the camera towards whatever all features ask for together, so
// switching this off lets the camera glide to a stop.

(() => {
  const DRIFT = 2;                          // spacings per second, zoomed right out
  const SWAY = [[0.45, 19], [0.2, 7.3]];    // the course wanders: radians either way, every so many seconds

  World.add({
    id: 'float', name: 'Camera floats', stage: 'over', order: 0, key: 'f',
    frame(dt, ctx) {
      const cam = ctx.camera;
      const turn = Math.atan2(Math.sin(cam.course - cam.heading), Math.cos(cam.course - cam.heading));
      cam.heading += turn * (1 - Math.exp(-0.6 * dt));
      let a = cam.heading;
      for (const [swing, every] of SWAY) a += swing * Math.sin(ctx.seconds * 6.283 / every + every);
      cam.drift(Math.cos(a) * DRIFT / ctx.zoom, Math.sin(a) * DRIFT / ctx.zoom);
    },
  });
})();
