'use strict';
// Runs the show: the screen starts as one colour of static — the colour of one
// of the low states — and particles of that state appear in it. A spark goes
// into the centre, and from then on small random bursts of energy keep
// arriving, so the reaction never repeats and never finishes.

(() => {
  const SPARK_AFTER = 1.5;   // seconds between the last particle appearing and the spark
  const TICK = 1 / 60;

  const stage = document.getElementById('stage');
  const map = document.getElementById('map');
  const status = document.getElementById('status');
  const mapButton = document.getElementById('map-button');
  const restartButton = document.getElementById('restart-button');

  let sim = null, density = 6.2, seed = (Date.now() % 100000) | 1;
  let seconds = 0, owed = 0, last = 0, readyAt = -1, paused = false;
  let fps = 60;

  function build() {
    const vessel = Render.layout(density);
    sim = Sim.create(vessel.width, vessel.height, seed++);
    Render.bind(sim);
    readyAt = -1; owed = 0;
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
    while (owed >= TICK) {
      owed -= TICK;
      Sim.step(sim, TICK);
      if (sim.emerging || sim.bursting) continue;
      if (readyAt < 0) readyAt = sim.time;
      if (sim.time - readyAt > SPARK_AFTER) {          // the opening spark, then the bursts begin
        Sim.inject(sim, sim.width / 2, sim.height / 2);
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
    status.textContent = `${phase}  ·  ${p.alive} snowflakes  ·  ${p.meanLayers.toFixed(1)} layers each  ·  ` +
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
    else if (k === 'd') Render.setStyle(Render.R.style === 'drawn' ? 'stylised' : 'drawn');
    else if (k === '=' || k === '+') { density = Math.min(12, density + 0.8); build(); }
    else if (k === '-') { density = Math.max(3.4, density - 0.8); build(); }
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
