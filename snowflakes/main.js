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
//
// What is in the world beyond the vessel and the static is a list of FEATURES
// (world.js, features/). This file runs their hooks at the right moments,
// owns the camera they steer, and shows the list so they can be switched on
// and off and moved.

(() => {
  const TICK = 1 / 30;
  const PACE = 1.5;          // how fast the vessel's own clock runs against ours: everything in it happens this much sooner
  const HEAD_START = 20;     // seconds the reaction has already been running when we jump in
  const WORLD = 2;           // the surface is this many screens across, and this many down
  const PAN = 0.7;           // holding an arrow key moves this many screen-heights (shorter side) a second
  const OUT = 56;            // zoomed right out, the screen's shorter side shows this many spacings
  const IN = 14;             // and zoomed right in, this many
  // The surface: three quarters open water, the rest rock — fertile ground
  // packed solid with snowflakes from the start, in masses tens of spacings
  // across with ragged edges, that hold together even where no energy reaches
  // and keep to their ground: hardly anything new appears out on the water.
  const SURFACE = { patch: 34, water: 0.75, shore: 0.03, rough: 0.3, region: 40, scale: [1.2, 2.1], skew: 1.5,
                    lively: 9, packed: true, hold: 1, border: 0.93,
                    // the rocks travel over the sea floor: the ground they stand on drifts (its broad shape one way, its
                    // finer shape and its ragged edge other ways), the rock takes the ground arriving ahead of it, and
                    // what is left behind on open water goes
                    travel: [[0.4, 0.1], [0.15, -0.25], [-0.2, 0.3]], sprout: 0.5, erode: 0.12 };
  const GLIDE = 1.5;         // how quickly the camera takes up the drift it is asked for (and loses it), per second

  const stage = document.getElementById('stage');
  const map = document.getElementById('map');
  const status = document.getElementById('status');
  const mapButton = document.getElementById('map-button');
  const restartButton = document.getElementById('restart-button');
  const featuresButton = document.getElementById('features-button');
  const featureList = document.getElementById('features');
  const coloursButton = document.getElementById('colours-button');
  const colourPanel = document.getElementById('colours');
  const ctx = Render.ctx;

  let sim = null, seed = (Date.now() % 100000) | 1;
  let seconds = 0, owed = 0, last = 0, paused = false;
  let fps = 60;
  // Sharpness: the share of the screen's own resolution that is drawn. It
  // steps down by itself when the machine cannot keep up (below SLOW frames a
  // second for PATIENCE seconds), and Q steps through the levels by hand.
  const SHARP = [1, 0.75, 0.5], SLOW = 28, PATIENCE = 3;
  let sharpAt = 0, slowFor = 0, byHand = false;
  function sharpen(level) {
    sharpAt = level; slowFor = -2; fps = 60;           // (and give the new level a moment before judging it)
    Render.sharpen(SHARP[level], OUT, base * zoom);
    World.all('resize', ctx);
  }
  // The camera: its top-left corner on the surface (spacings), the way it is
  // heading and the way it has been told to head (radians, 0 = right).
  // Features move it by asking for a drift, in spacings per second; each
  // frame it eases towards the sum of what was asked for.
  const cam = {
    x: 0, y: 0, heading: 0.3, course: 0.3,
    asked: { x: 0, y: 0 }, moving: { x: 0, y: 0 },
    drift(dx, dy) { this.asked.x += dx; this.asked.y += dy; },
  };
  ctx.camera = cam;
  let view = null;
  // the zoom: 1 is right out. It eases towards zoomTo, about the point `pivot` on screen.
  let base = 0, zoom = 1, zoomTo = 1, pivot = { x: 0, y: 0 };
  // the arrow keys held down, and how fast they are moving the camera, screen px a second
  const held = new Set(), push = { x: 0, y: 0 };
  const ARROWS = { arrowright: [1, 0], arrowleft: [-1, 0], arrowdown: [0, 1], arrowup: [0, -1] };

  function build() {
    view = Render.layout(OUT);                 // what the screen shows zoomed right out
    base = Render.R.unit; zoom = zoomTo = ctx.zoom = 1;
    sim = Sim.create(Math.round(view.width * WORLD), Math.round(view.height * WORLD), seed++, SURFACE);
    Render.bind(sim);
    World.all('resize', ctx);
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
      if (crowd > best) { best = crowd; cam.x = x - view.width / zoom / 2; cam.y = y - view.height / zoom / 2; }
    }
    Sim.inject(sim, cam.x + view.width / zoom / 2, cam.y + view.height / zoom / 2, Sim.SPARK * 6, 5);
    cam.moving.x = cam.moving.y = 0;
    Render.look(cam.x, cam.y);
    Render.flood();
    owed = 0;
    World.all('bind', sim, ctx);               // every feature lays out what belongs to this vessel
  }

  // The arrow keys move the camera while they are held, at the same pace
  // across the screen at any zoom, and the float then carries on that way.
  function pan(dt) {
    let x = 0, y = 0;
    for (const key of held) { x += ARROWS[key][0]; y += ARROWS[key][1]; }
    const length = Math.hypot(x, y), speed = PAN * Math.min(innerWidth, innerHeight);
    if (length > 0) { x *= speed / length; y *= speed / length; cam.course = cam.heading = Math.atan2(y, x); }
    const ease = 1 - Math.exp(-10 * dt);
    push.x += (x - push.x) * ease; push.y += (y - push.y) * ease;
    cam.x += push.x * dt / (base * zoom); cam.y += push.y * dt / (base * zoom);
  }

  // Zoom by `factor` about the point (x, y) on screen, no further than right in or right out.
  function zoomBy(factor, x, y, atOnce = false) {
    zoomTo = Math.min(OUT / IN, Math.max(1, zoomTo * factor));
    pivot = { x, y };
    if (atOnce) lens(1);
  }

  // Ease the zoom towards where it was sent, keeping the surface under the pivot where it is.
  function lens(dt) {
    const before = zoom;
    zoom += (zoomTo - zoom) * (1 - Math.exp(-12 * dt));
    if (Math.abs(zoomTo - zoom) < 1e-3 || dt >= 1) zoom = zoomTo;
    if (zoom !== before) {
      cam.x += pivot.x / (base * before) - pivot.x / (base * zoom);
      cam.y += pivot.y / (base * before) - pivot.y / (base * zoom);
      Render.scale(base * zoom);
      ctx.zoom = zoom;
    }
    Render.look(cam.x, cam.y);
  }

  function restart() {
    Sim.sow(sim);
    dive();
  }

  function sparkAt(x, y) {
    const [vx, vy] = Render.toVessel(x, y);
    Sim.inject(sim, vx, vy, Sim.SPARK * 3 / zoom ** 1.5, 3 / zoom);   // about the same size on screen at any zoom
  }

  function advance(dt) {
    seconds += dt; owed += dt;
    ctx.seconds = seconds;
    // features ask the camera to drift; it eases towards what they ask for
    cam.asked.x = cam.asked.y = 0;
    World.run('frame', dt, ctx);
    const ease = 1 - Math.exp(-GLIDE * dt);
    cam.moving.x += (cam.asked.x - cam.moving.x) * ease; cam.moving.y += (cam.asked.y - cam.moving.y) * ease;
    cam.x += cam.moving.x * dt; cam.y += cam.moving.y * dt;
    owed = Math.min(owed, 2 * TICK);          // on a slow machine, fall behind rather than pile up
    while (owed >= TICK) { owed -= TICK; Sim.step(sim, TICK * PACE); World.run('step', sim, TICK * PACE, ctx); }
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    fps = fps * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05;
    if (sim && !paused && !byHand && sharpAt < SHARP.length - 1 && !document.hidden) {
      slowFor = fps < SLOW ? slowFor + dt : Math.min(slowFor, 0);
      if (slowFor > PATIENCE) sharpen(sharpAt + 1);
    }
    if (sim) {
      if (!paused) advance(dt);
      pan(dt);
      lens(dt);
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
    const phase = paused ? 'paused' : World.isOn('float') ? 'floating' : 'holding still';
    let members = 0;
    for (let i = 0; i < sim.cap; i++) if (!sim.absent[i] && sim.crystal[i] > 0.5) members++;
    status.textContent = `${phase}  ·  ${Render.R.visible} of ${p.alive} snowflakes in view  ·  ${p.meanLayers.toFixed(1)} layers each  ·  ` +
      `${members} crystallised  ·  ${p.busy} changing  ·  heat ${heat.toFixed(0)} q  ·  ${Math.round(fps)} fps` + (sharpAt ? `  ·  sharpness ${SHARP[sharpAt] * 100}%` : '');
  }

  function toggleMap() {
    map.hidden = !map.hidden;
    mapButton.setAttribute('aria-pressed', String(!map.hidden));
    mapButton.textContent = map.hidden ? 'State map' : 'Close map';
    document.body.classList.toggle('mapping', !map.hidden);
  }

  // The list of features: each a switch, with arrows to move it earlier or
  // later among those of its stage. Rebuilt whenever anything about them changes.
  function listFeatures() {
    featureList.textContent = '';
    for (const stageName of World.STAGES) {
      const peers = World.features.filter(f => f.stage === stageName);
      if (!peers.length) continue;
      const heading = document.createElement('div');
      heading.className = 'stage'; heading.textContent = stageName;
      featureList.append(heading);
      peers.forEach((f, at) => {
        const row = document.createElement('div'), toggle = document.createElement('button');
        row.className = 'row';
        toggle.type = 'button'; toggle.className = 'switch';
        toggle.setAttribute('aria-pressed', String(f.on));
        toggle.textContent = `${f.on ? '●' : '○'} ${f.name}${f.key ? `  [${f.key.toUpperCase()}]` : ''}`;
        toggle.addEventListener('click', () => World.toggle(f.id));
        row.append(toggle);
        for (const [by, label, word] of [[-1, '↑', 'earlier'], [1, '↓', 'later']]) {
          const arrow = document.createElement('button');
          arrow.type = 'button'; arrow.className = 'nudge'; arrow.textContent = label;
          arrow.setAttribute('aria-label', `Draw ${f.name} ${word}`);
          arrow.disabled = !peers[at + by];
          arrow.addEventListener('click', () => World.nudge(f.id, by));
          row.append(arrow);
        }
        featureList.append(row);
      });
    }
  }
  function toggleFeatures(show = featureList.hidden) {
    featureList.hidden = !show;
    featuresButton.setAttribute('aria-pressed', String(show));
    if (show) toggleColours(false);                    // they share a corner
  }
  World.onChange(listFeatures);

  // The colours: the ready-made schemes, a swatch to pick for each base
  // colour, and all of them as text to copy. Built once; kept in step with the Palette.
  const swatches = {}, schemeButtons = {};
  let asText = null, corals = null;
  function listColours() {
    const schemes = document.createElement('div');
    schemes.className = 'schemes';
    for (const name of Object.keys(Palette.SCHEMES)) {
      const b = schemeButtons[name] = document.createElement('button');
      b.type = 'button'; b.textContent = name[0].toUpperCase() + name.slice(1);
      b.addEventListener('click', () => Palette.use(name));
      schemes.append(b);
    }
    colourPanel.append(schemes);
    for (const [part, label] of Palette.PARTS) {
      const row = document.createElement('label'), pick = swatches[part] = document.createElement('input');
      row.className = 'row'; row.textContent = label;
      pick.type = 'color';
      pick.addEventListener('input', () => Palette.set(part, pick.value));
      row.append(pick);
      colourPanel.append(row);
    }
    // the gradients this scheme's corals burst in
    const heading = document.createElement('div');
    heading.className = 'note'; heading.textContent = 'Corals burst in:';
    corals = document.createElement('div');
    colourPanel.append(heading, corals);
    asText = document.createElement('textarea');
    asText.className = 'as-text'; asText.readOnly = true; asText.rows = 4;
    asText.setAttribute('aria-label', 'All the colours as text');
    asText.addEventListener('focus', () => asText.select());
    const note = document.createElement('div');
    note.className = 'note'; note.textContent = 'Click the text to select it for copying.';
    colourPanel.append(asText, note);
    showColours();
  }
  function showColours() {
    for (const [part] of Palette.PARTS) if (document.activeElement !== swatches[part]) swatches[part].value = Palette.hex(part);
    for (const [name, b] of Object.entries(schemeButtons)) b.setAttribute('aria-pressed', String(Palette.current === name));
    asText.value = Palette.text();
    corals.textContent = '';
    const all = Palette.blooms();
    for (const name of all.slice(0, 10)) {
      const g = GRADIENTS.find(each => each.name === name);
      if (!g) continue;
      const strip = document.createElement('div'), named = document.createElement('div');
      strip.className = 'strip'; named.className = 'named'; named.textContent = name;
      strip.style.background = 'linear-gradient(to right, ' + g.stops.map(s => `rgb(${s.color.join(',')}) ${(s.position * 100).toFixed(1)}%`).join(', ') + ')';
      corals.append(strip, named);
    }
    if (all.length > 10) { const more = document.createElement('div'); more.className = 'named'; more.textContent = `and ${all.length - 10} more`; corals.append(more); }
  }
  function toggleColours(show = colourPanel.hidden) {
    colourPanel.hidden = !show;
    coloursButton.setAttribute('aria-pressed', String(show));
    if (show) toggleFeatures(false);
  }
  listColours();
  Palette.on(showColours);

  // A tap or click sends energy in; two fingers pinch to zoom; the wheel zooms about the cursor.
  const fingers = new Map();
  let pinched = false, spread = 0;
  const fingerSpread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  stage.addEventListener('pointerdown', e => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) pinched = false;
    if (fingers.size === 2) { pinched = true; spread = fingerSpread(); }
  });
  stage.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size !== 2) return;
    const [a, b] = [...fingers.values()], now = fingerSpread();
    if (spread > 0 && now > 0) zoomBy(now / spread, (a.x + b.x) / 2, (a.y + b.y) / 2, true);
    spread = now;
  });
  const lift = e => {
    const lone = fingers.size === 1 && fingers.has(e.pointerId) && !pinched;
    fingers.delete(e.pointerId);
    if (lone && e.type === 'pointerup' && map.hidden) sparkAt(e.clientX, e.clientY);
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), e.clientX, e.clientY);
  }, { passive: false });
  map.addEventListener('pointerdown', toggleMap);
  mapButton.addEventListener('click', toggleMap);
  featuresButton.addEventListener('click', () => toggleFeatures());
  coloursButton.addEventListener('click', () => toggleColours());
  restartButton.addEventListener('click', restart);
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;   // typing or picking, not steering
    const k = e.key.toLowerCase();
    if (k === ' ') { paused = !paused; e.preventDefault(); }
    else if (k === 'm') toggleMap();
    else if (k === 'escape' && !map.hidden) toggleMap();
    else if (k === 'r') restart();
    else if (k === 'h') document.body.classList.toggle('bare');
    else if (k === 'l') toggleFeatures();
    else if (k === 'q') { byHand = true; sharpen((sharpAt + 1) % SHARP.length); }
    else if (k === 'p') toggleColours();
    else if (ARROWS[k]) { held.add(k); e.preventDefault(); }
    else if (k === 'd') {
      if (Render.R.style === 'drawn') Render.setStyle('stylised');
      else Render.loadImages().then(() => Render.setStyle('drawn'), err => { status.textContent = err.message; });
    }
    else if (k === '=' || k === '+') zoomBy(1.3, innerWidth / 2, innerHeight / 2);
    else if (k === '-') zoomBy(1 / 1.3, innerWidth / 2, innerHeight / 2);
    else if (World.forKey(k)) World.toggle(World.forKey(k).id);      // a feature's own key switches it
  });

  addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());

  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 160); });

  Promise.resolve().then(() => {
    Render.init(stage);
    listFeatures();
    build();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) paused = true;
    setInterval(describe, 250); describe();
    requestAnimationFrame(frame);
  }).catch(err => { status.textContent = `Could not start: ${err.message}`; });

  // for poking at it from the console
  window.snow = { get sim() { return sim; }, Render, World, restart };
})();
