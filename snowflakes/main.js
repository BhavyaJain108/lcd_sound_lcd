'use strict';
// Runs the show. The surface is many screens across, and the screen is a
// camera floating slowly over it. It starts as green static — green water,
// the colour of the Burst, the low state every run begins with — and Bursts
// appear in it. A spark goes in under the camera, and others across the
// surface, and from then on small random bursts of energy keep arriving, so
// the reaction never repeats and never finishes. Parts of the surface are
// fertile and parts are open water, and in some regions everything runs
// larger: floating on, we meet larger and smaller structures.

(() => {
  const SPARK_AFTER = 1.5;   // seconds between the last particle appearing and the spark
  const TICK = 1 / 60;
  const WORLD = 4;           // the surface is this many screens across, and this many down
  const DRIFT = 0.5;         // how fast we float over it, spacings per second
  const SWAY = [[0.45, 19], [0.2, 7.3]];   // the course wanders: radians either way, every so many seconds

  const stage = document.getElementById('stage');
  const map = document.getElementById('map');
  const status = document.getElementById('status');
  const mapButton = document.getElementById('map-button');
  const restartButton = document.getElementById('restart-button');

  let sim = null, density = 14, seed = (Date.now() % 100000) | 1;
  let seconds = 0, owed = 0, last = 0, readyAt = -1, paused = false;
  let fps = 60;
  // the camera: its top-left corner on the surface, the way it is heading and
  // the way it has been told to head (radians, 0 = right), and how fast, 0..1
  let view = null, cam = { x: 0, y: 0 }, heading = 0.3, course = 0.3, afloat = true, way = 0;

  function build() {
    view = Render.layout(density);
    sim = Sim.create(Math.round(view.width * WORLD), Math.round(view.height * WORLD), seed++, true);
    Render.bind(sim);
    // start over the most fertile of a few stretches, so there is something to see
    let best = -1;
    for (let k = 0; k < 40; k++) {
      const x = Math.random() * sim.width, y = Math.random() * sim.height;
      let ground = 0;
      for (const [ox, oy] of [[0, 0], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
        ground += sim.fertile(x + ox * view.width, y + oy * view.height);
      }
      if (ground > best) { best = ground; cam.x = x - view.width / 2; cam.y = y - view.height / 2; }
    }
    Render.look(cam.x, cam.y);
    readyAt = -1; owed = 0;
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
    Render.flood();
    readyAt = -1; owed = 0;
  }

  function sparkAt(x, y) {
    const [vx, vy] = Render.toVessel(x, y);
    Sim.inject(sim, vx, vy, Sim.SPARK * 0.4, 0.9);
  }

  function advance(dt) {
    seconds += dt; owed += dt;
    float(dt);
    while (owed >= TICK) {
      owed -= TICK;
      Sim.step(sim, TICK);
      if (sim.emerging || sim.bursting) continue;
      if (readyAt < 0) readyAt = sim.time;
      if (sim.time - readyAt > SPARK_AFTER) {
        // the opening spark under the camera, smaller ones on fertile ground
        // all over the surface, and then the bursts begin
        Sim.inject(sim, cam.x + view.width / 2, cam.y + view.height / 2);
        for (let k = 0; k < WORLD * WORLD * 3; k++) {
          const x = Math.random() * sim.width, y = Math.random() * sim.height;
          if (Math.random() < sim.fertile(x, y)) Sim.inject(sim, x, y, Sim.SPARK * 0.5);
        }
        sim.bursting = true;
      }
    }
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
    const phase = paused ? 'paused' : sim.emerging ? `${sim.origin.name} appearing`
      : !sim.bursting ? 'waiting for the spark' : 'reacting';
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
    else if (k === '=' || k === '+') { density = Math.min(20, density + 1); build(); }
    else if (k === '-') { density = Math.max(3.5, density - 1); build(); }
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
