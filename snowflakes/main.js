'use strict';
// Runs the show. The surface is many screens across, and the screen is a
// camera floating slowly over it. We jump in where the reaction is already
// minutes old — the vessel is skipped ahead before the first frame — and
// over a structure, with a spark under the camera for good measure. The water
// is green static, the colour of the Burst, the low state everything began
// as. Small random bursts of energy keep arriving, so the reaction never
// repeats and never finishes. Parts of the surface are fertile and parts are
// open water, and in some regions everything runs larger: floating on, we
// meet larger and smaller structures.

(() => {
  const TICK = 1 / 30;
  const HEAD_START = 20;     // seconds the reaction has already been running when we jump in
  const WORLD = 2;           // the surface is this many screens across, and this many down
  const DRIFT = 2;           // how fast we float over it, spacings per second
  // The surface: three quarters open water, the rest rock — fertile ground
  // packed solid with snowflakes from the start, in masses tens of spacings
  // across with ragged edges, that hold together even where no energy reaches.
  const SURFACE = { patch: 34, water: 0.75, shore: 0.03, rough: 0.3, region: 40, scale: [1.2, 2.1], skew: 1.5,
                    lively: 4, packed: true, hold: 1 };
  const SWAY = [[0.45, 19], [0.2, 7.3]];   // the course wanders: radians either way, every so many seconds

  const stage = document.getElementById('stage');
  const map = document.getElementById('map');
  const status = document.getElementById('status');
  const mapButton = document.getElementById('map-button');
  const restartButton = document.getElementById('restart-button');

  let sim = null, density = 56, seed = (Date.now() % 100000) | 1;
  let seconds = 0, owed = 0, last = 0, paused = false;
  let fps = 60;
  // the camera: its top-left corner on the surface, the way it is heading and
  // the way it has been told to head (radians, 0 = right), and how fast, 0..1
  let view = null, cam = { x: 0, y: 0 }, heading = 0.3, course = 0.3, afloat = true, way = 0;

  function build() {
    view = Render.layout(density);
    sim = Sim.create(Math.round(view.width * WORLD), Math.round(view.height * WORLD), seed++, SURFACE);
    Render.bind(sim);
    dive();
  }

  // Jump in: skip the vessel ahead, and put the camera over the most crowded
  // of a few stretches, with a spark under it.
  function dive() {
    Sim.warm(sim, HEAD_START);
    const reach = Math.min(view.width, view.height) * 0.4;
    let best = -1;
    for (let k = 0; k < 12; k++) {
      const x = Math.random() * sim.width, y = Math.random() * sim.height, crowd = Sim.crowd(sim, x, y, reach);
      if (crowd > best) { best = crowd; cam.x = x - view.width / 2; cam.y = y - view.height / 2; }
    }
    Sim.inject(sim, cam.x + view.width / 2, cam.y + view.height / 2, Sim.SPARK * 6, 5);
    Render.look(cam.x, cam.y);
    Render.flood();
    owed = 0;
  }

  // Float on: the course sways a little either side of where it was told to head.
  function float(dt) {
    way += ((afloat ? 1 : 0) - way) * (1 - Math.exp(-1.5 * dt));
    const turn = Math.atan2(Math.sin(course - heading), Math.cos(course - heading));
    heading += turn * (1 - Math.exp(-0.6 * dt));
    let a = heading;
    for (const [swing, every] of SWAY) a += swing * Math.sin(seconds * 6.283 / every + every);
    cam.x += Math.cos(a) * DRIFT * way * dt; cam.y += Math.sin(a) * DRIFT * way * dt;
    Render.look(cam.x, cam.y);
  }

  function restart() {
    Sim.sow(sim);
    dive();
  }

  function sparkAt(x, y) {
    const [vx, vy] = Render.toVessel(x, y);
    Sim.inject(sim, vx, vy, Sim.SPARK * 3, 3);
  }

  function advance(dt) {
    seconds += dt; owed += dt;
    float(dt);
    owed = Math.min(owed, 2 * TICK);          // on a slow machine, fall behind rather than pile up
    while (owed >= TICK) { owed -= TICK; Sim.step(sim, TICK); }
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    fps = fps * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05;
    if (sim) {
      if (!paused) advance(dt);
      Render.draw(sim, seconds, !paused);
      if (!map.hidden) Render.drawMap(map, sim);
    }
    requestAnimationFrame(frame);
  }

  function describe() {
    if (!sim) return;
    let heat = 0;
    for (let c = 0; c < sim.heat.length; c++) heat += sim.heat[c];
    const p = Sim.population(sim);
    const phase = paused ? 'paused' : afloat ? 'floating' : 'holding still';
    let members = 0;
    for (let i = 0; i < sim.cap; i++) if (!sim.absent[i] && sim.crystal[i] > 0.5) members++;
    status.textContent = `${phase}  ·  ${Render.R.visible} of ${p.alive} snowflakes in view  ·  ${p.meanLayers.toFixed(1)} layers each  ·  ` +
      `${members} crystallised  ·  ${p.busy} changing  ·  heat ${heat.toFixed(0)} q  ·  ${Math.round(fps)} fps`;
  }

  function toggleMap() {
    map.hidden = !map.hidden;
    mapButton.setAttribute('aria-pressed', String(!map.hidden));
    mapButton.textContent = map.hidden ? 'State map' : 'Close map';
    document.body.classList.toggle('mapping', !map.hidden);
  }

  stage.addEventListener('pointerdown', e => { if (map.hidden) sparkAt(e.clientX, e.clientY); });
  map.addEventListener('pointerdown', toggleMap);
  mapButton.addEventListener('click', toggleMap);
  restartButton.addEventListener('click', restart);
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { paused = !paused; e.preventDefault(); }
    else if (k === 'm') toggleMap();
    else if (k === 'escape' && !map.hidden) toggleMap();
    else if (k === 'r') restart();
    else if (k === 'h') document.body.classList.toggle('bare');
    else if (k === 'f') afloat = !afloat;
    else if (k.startsWith('arrow')) {
      course = { arrowright: 0, arrowdown: Math.PI / 2, arrowleft: Math.PI, arrowup: -Math.PI / 2 }[k];
      afloat = true; e.preventDefault();
    }
    else if (k === 'd') Render.setStyle(Render.R.style === 'drawn' ? 'stylised' : 'drawn');
    else if (k === '=' || k === '+') { density = Math.min(80, density + 6); build(); }
    else if (k === '-') { density = Math.max(20, density - 6); build(); }
  });

  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 160); });

  Render.loadImages().then(() => {
    Render.init(stage);
    build();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) paused = true;
    setInterval(describe, 250); describe();
    requestAnimationFrame(frame);
  }).catch(err => { status.textContent = `Could not start: ${err.message}`; });

  // for poking at it from the console
  window.snow = { get sim() { return sim; }, Render, restart };
})();
