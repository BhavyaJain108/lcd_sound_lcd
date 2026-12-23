'use strict';
// The world is made of FEATURES. A feature is one thing added to it — the
// relief of the ground, the shadows, the way the camera floats — written as
// one object in one file under features/, and registered with World.add().
// Nothing else needs editing: the page runs whatever is registered, in order,
// and anything can be switched off or moved.
//
// A feature:
//
//   World.add({
//     id: 'my-thing',          // unique, used to look it up
//     name: 'My thing',        // shown in the list of features
//     on: true,                // whether it starts switched on (default true)
//     stage: 'over',           // when its draw() runs each frame: 'ground', 'flakes' or 'over'
//     order: 50,               // where within that stage: lower runs first (default 50)
//     key: 'b',                // optional: a key that switches it on and off
//
//     init(ctx) {},            // once, when drawing is ready: compile programs, make buffers
//     bind(sim, ctx) {},       // whenever there is a new vessel, and on Restart: lay out whatever belongs to it
//     resize(ctx) {},          // after the screen changed size (screen-sized buffers)
//     frame(dt, ctx) {},       // once a frame while not paused, before the vessel steps: move the camera, keep time
//     step(sim, dt, ctx) {},   // after every step of the vessel: watch it, or act on it through Sim's functions
//     draw(ctx) {},            // each frame, in its stage
//     tier(tier, ctx) {},      // just before each tier of snowflake layers is drawn (what the shadows use)
//   });
//
// Every hook is optional. init, bind and resize are called whether the
// feature is on or off, so that it is ready when switched on; the others only
// while it is on. `ctx` is described in README.md ("Adding a feature") and built in
// render.js.
//
// The three stages, in the order a frame is drawn:
//   'ground' — the static is on screen; snowflakes are not yet. For things that lie on or in the surface.
//   'flakes' — the snowflakes themselves (a feature of their own, order 50).
//   'over'   — after the snowflakes. For things above everything.
//
// No drawing in here, and no page: node can load it.

const World = (() => {
  const STAGES = ['ground', 'flakes', 'over'];
  const features = [];          // kept sorted: by stage, then order, then the order they were added
  const byId = new Map();
  const listeners = [];
  let ready = null;             // the ctx, once init has run

  const rank = f => STAGES.indexOf(f.stage) * 1e6 + f.order;
  function sort() {
    features.sort((a, b) => rank(a) - rank(b) || a.added - b.added);
  }
  const changed = () => { for (const fn of listeners) fn(); };

  // Register a feature. Safe before or after init: a late one is initialised at once.
  function add(feature) {
    if (!feature || !feature.id) throw new Error('a feature needs an id');
    if (byId.has(feature.id)) throw new Error(`there is already a feature called ${feature.id}`);
    if (feature.stage === undefined) feature.stage = 'over';
    if (!STAGES.includes(feature.stage)) throw new Error(`${feature.id}: stage must be one of ${STAGES.join(', ')}`);
    if (feature.order === undefined) feature.order = 50;
    if (feature.on === undefined) feature.on = true;
    if (!feature.name) feature.name = feature.id;
    feature.added = features.length;
    features.push(feature); byId.set(feature.id, feature);
    sort();
    if (ready && feature.init) feature.init(ready);
    changed();
    return feature;
  }

  const get = id => byId.get(id);
  const isOn = id => { const f = byId.get(id); return !!f && f.on; };

  // Switch a feature on or off (or over, with no second argument).
  function toggle(id, on) {
    const f = byId.get(id);
    if (!f) return false;
    f.on = on === undefined ? !f.on : !!on;
    changed();
    return f.on;
  }

  // Give a feature a new place in its stage (and, optionally, a new stage).
  function move(id, order, stage) {
    const f = byId.get(id);
    if (!f) return;
    if (stage !== undefined) { if (!STAGES.includes(stage)) throw new Error(`no stage called ${stage}`); f.stage = stage; }
    f.order = order;
    sort(); changed();
  }

  // Move a feature one place earlier (-1) or later (+1) among those of its stage.
  function nudge(id, by) {
    const f = byId.get(id), peers = features.filter(g => g.stage === f.stage);
    const at = peers.indexOf(f), other = peers[at + by];
    if (!other) return;
    const mine = f.order, theirs = other.order;
    // swap places; if they shared an order, step just past the other one
    f.order = mine === theirs ? theirs + by * 0.5 : theirs;
    other.order = mine;
    sort(); changed();
  }

  // Call a hook on every feature that is switched on and has it.
  function run(hook, a, b, c) {
    for (let k = 0; k < features.length; k++) {
      const f = features[k];
      if (f.on && f[hook]) f[hook](a, b, c);
    }
  }

  // Call a hook on every feature that has it, on or off (so one switched on later is ready).
  function all(hook, a, b, c) {
    for (const f of features.slice()) if (f[hook]) f[hook](a, b, c);
  }

  // Draw one stage.
  function draw(stage, ctx) {
    for (let k = 0; k < features.length; k++) {
      const f = features[k];
      if (f.on && f.stage === stage && f.draw) f.draw(ctx);
    }
  }

  // Drawing is ready: initialise everything registered so far (whether on or off, so it can be switched on later).
  function init(ctx) {
    ready = ctx;
    all('init', ctx);
  }

  // The feature a key switches, if any.
  const forKey = key => features.find(f => f.key === key);

  return { STAGES, features, add, get, isOn, toggle, move, nudge, run, all, draw, init, forKey,
           onChange: fn => listeners.push(fn) };
})();

if (typeof module !== 'undefined') module.exports = World;
