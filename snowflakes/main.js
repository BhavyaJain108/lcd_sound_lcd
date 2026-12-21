'use strict';
// Runs the show: the screen starts as one colour of static, low states appear
// in it, a spark goes into the centre, the chain reaction runs its course, and
// once everything has come to rest the pump empties the vessel to start again.

(() => {
  const SPARK_AFTER = 1.8;   // seconds of stillness, once every low state is in, before the spark
  const REST_BEFORE_PUMP = 7; // seconds of stillness before the vessel empties
  const TICK = 1 / 60;

  const field = document.getElementById('field');
  const flakes = document.getElementById('flakes');
  const map = document.getElementById('map');
  const status = document.getElementById('status');
  const mapButton = document.getElementById('map-button');
  const restartButton = document.getElementById('restart-button');

  let sim = null, density = 6.6, seed = (Date.now() % 100000) | 1;
  let seconds = 0, owed = 0, last = 0, sparked = false, paused = false, loop = true;
  let fps = 60;

  function build() {
    const grid = Render.layout(field, flakes, density);
    sim = Sim.create(grid.cols, grid.rows, seed++);
    sparked = false; seconds = 0; owed = 0;
  }

  function restart() {
    Sim.sow(sim);
    sparked = false; owed = 0;
  }

  function sparkCentre() {
    Sim.inject(sim, (sim.cols - 1) / 2, (sim.rows - 1) / 2);
    sparked = true;
  }

  function sparkAt(x, y) {
    if (sim.pumping) return;
    const [sx, sy] = Render.toSquare(x, y);
    Sim.inject(sim, sx, sy, Sim.SPARK * 0.6);
    if (!sim.emerging) sparked = true;
  }

  function advance(dt) {
    seconds += dt; owed += dt;
    while (owed >= TICK) {
      owed -= TICK;
      Sim.step(sim, TICK);
      if (!sparked && !sim.pumping && !sim.emerging && sim.time - sim.lastChange > SPARK_AFTER) sparkCentre();
      else if (sparked && loop && !sim.pumping && sim.time - sim.lastChange > REST_BEFORE_PUMP &&
               !sim.trans.some(Boolean)) { Sim.pump(sim); sparked = false; }
    }
    Render.stepField(sim);
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    fps = fps * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05;
    if (sim) {
      if (!paused) advance(dt);
      Render.drawField();
      Render.drawFlakes(sim, seconds);
      if (!map.hidden) Render.drawMap(map, sim);
    }
    requestAnimationFrame(frame);
  }

  function describe() {
    if (!sim) return;
    let heat = 0, busy = 0;
    for (let i = 0; i < sim.n; i++) { heat += sim.heat[i]; if (sim.trans[i]) busy++; }
    const c = Sim.census(sim);
    const phase = paused ? 'paused' : sim.pumping ? 'emptying the vessel'
      : sim.emerging ? 'low states appearing'
      : !sparked ? 'low states, waiting for the spark' : busy ? 'reacting' : 'at rest';
    status.textContent = `${phase}  ·  ${c.full}/${sim.n} full  ·  ${busy} in transition  ·  ` +
      `heat ${heat.toFixed(0)} q  ·  ${Math.round(fps)} fps`;
  }

  function toggleMap() {
    map.hidden = !map.hidden;
    mapButton.setAttribute('aria-pressed', String(!map.hidden));
    mapButton.textContent = map.hidden ? 'State map' : 'Close map';
    document.body.classList.toggle('mapping', !map.hidden);
  }

  flakes.addEventListener('pointerdown', e => { if (map.hidden) sparkAt(e.clientX, e.clientY); });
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
    else if (k === 'l') loop = !loop;
    else if (k === 'h') document.body.classList.toggle('bare');
    else if (k === '=' || k === '+') { density = Math.min(12, density + 0.8); build(); }
    else if (k === '-') { density = Math.max(3.4, density - 0.8); build(); }
  });

  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 160); });

  Render.loadImages().then(() => {
    build();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) paused = true;
    setInterval(describe, 250); describe();
    requestAnimationFrame(frame);
  }).catch(err => { status.textContent = `Could not start: ${err.message}`; });

  // for poking at it from the console
  window.snow = { get sim() { return sim; }, Render, restart, sparkCentre };
})();
