'use strict';
// Run with:  node --test snowflakes/tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const Chem = require('../chemistry.js');
const Sim = require('../sim.js');

const DT = 1 / 60;

function run(sim, seconds, each) {
  for (let f = 0; f < seconds / DT; f++) { Sim.step(sim, DT); if (each) each(); }
}

// a vessel whose first particles have all appeared
function settled(width, height, seed) {
  const sim = Sim.create(width, height, seed);
  run(sim, Sim.EMERGE_SECONDS + 4);
  assert.equal(sim.emerging, false);
  return sim;
}

const books = sim => Sim.totalEnergy(sim) - sim.injected + sim.leaked + sim.lost;

test('the map is a consistent energy landscape', () => {
  for (const s of Chem.LOW_STATES) assert.ok(s.E <= 0.5, `${s.id} should store almost nothing`);
  for (const e of Chem.EDGES) {
    assert.ok(e.stored > 0, `${e.high.id} should store more than ${e.low.id}`);
    assert.ok(e.Ea > 0);
    assert.equal(e.fwd.barrier, e.rev.barrier);            // one hill, seen from both sides
    assert.equal(e.fwd.heat, -e.stored);                   // growing takes it all in
    assert.ok(e.rev.heat > 0 && e.rev.heat < e.stored);    // shedding gives back less
  }
  // every state can reach the full snowflake by growing alone
  const reaches = s => s === Chem.TOP || s.out.some(t => t.sign > 0 && reaches(t.to));
  for (const s of Chem.STATES) assert.ok(reaches(s), `${s.id} is a dead end`);
  for (const series of Chem.SERIES) {
    for (let k = 1; k < series.path.length; k++) {
      const from = Chem.byId[series.path[k - 1]], to = Chem.byId[series.path[k]];
      assert.ok(from.out.some(t => t.to === to && t.sign > 0), `${series.name}: no step ${from.id} -> ${to.id}`);
    }
  }
});

test('simplest to most complex takes at least 3 seconds on every path', () => {
  const fastest = s => s === Chem.TOP ? 0
    : Math.min(...s.out.filter(t => t.sign > 0).map(t => t.seconds + fastest(t.to)));
  for (const s of Chem.LOW_STATES) assert.ok(fastest(s) >= Chem.MIN_FULL_SECONDS - 1e-9, s.id);
});

test('the vessel starts empty, then fills with one low state at scattered spots', () => {
  const sim = Sim.create(9, 6, 3);
  assert.equal(Sim.population(sim).alive, 0);
  run(sim, Sim.EMERGE_SECONDS + 4);
  const p = Sim.population(sim);
  assert.ok(p.alive > 20);
  assert.equal(Sim.census(sim)[sim.origin.id], p.alive);   // all the same state
  assert.equal(sim.origin.layers.length, 1);
  // not on a grid: rows and columns would each repeat a coordinate many times over
  const xs = new Set(), ys = new Set();
  for (let i = 0; i < sim.cap; i++) if (!sim.absent[i]) { xs.add(sim.x[i].toFixed(2)); ys.add(sim.y[i].toFixed(2)); }
  assert.ok(xs.size > 0.8 * p.alive);
  assert.ok(ys.size > 0.8 * p.alive);
});

test('particles do not move once they have appeared', () => {
  const sim = settled(9, 6, 4);
  Sim.inject(sim, 4.5, 3, 200, 2);
  let checked = 0;
  for (let f = 0; f < 20 / DT; f++) {
    const was = Array.from(sim.absent), x = Array.from(sim.x), y = Array.from(sim.y);
    Sim.step(sim, DT);
    for (let i = 0; i < sim.cap; i++) {
      if (was[i] || sim.absent[i]) continue;            // only ones present before and after the tick
      assert.equal(sim.x[i], x[i]); assert.equal(sim.y[i], y[i]); checked++;
    }
  }
  assert.ok(checked > 1000);
});

test('without energy nothing grows', () => {
  const sim = settled(9, 6, 5);
  run(sim, 20);
  assert.equal(sim.grows, 0);
  assert.equal(Sim.population(sim).meanLayers, 1);
});

test('energy makes particles grow, and once it stops they fall back', () => {
  const sim = settled(11, 6, 6);
  Sim.inject(sim, 5.5, 3, 400, 3);
  run(sim, 15);
  assert.ok(sim.grows > 5 && Sim.population(sim).meanLayers > 1.1, 'the energy was not taken up');
  run(sim, 600);                                            // no bursts: starved
  assert.ok(Sim.population(sim).meanLayers < 1.05, `still at ${Sim.population(sim).meanLayers} layers each`);
  assert.ok(Math.abs(books(sim)) < 0.5);
});

// share of the vessel within 0.7 spacings of a snowflake
function covered(sim) {
  const seen = new Uint8Array(sim.gw * sim.gh);
  let n = 0;
  for (let i = 0; i < sim.cap; i++) {
    if (sim.absent[i]) continue;
    for (let gy = Math.max(0, Math.floor((sim.y[i] - 0.7) / Sim.CELL)); gy <= Math.min(sim.gh - 1, Math.floor((sim.y[i] + 0.7) / Sim.CELL)); gy++) {
      for (let gx = Math.max(0, Math.floor((sim.x[i] - 0.7) / Sim.CELL)); gx <= Math.min(sim.gw - 1, Math.floor((sim.x[i] + 0.7) / Sim.CELL)); gx++) {
        if (!seen[gy * sim.gw + gx]) { seen[gy * sim.gw + gx] = 1; n++; }
      }
    }
  }
  return n / seen.length;
}

test('with random bursts the reaction keeps going, in portions of the vessel, and never fills up', () => {
  for (const seed of [1, 2, 3]) {
    const sim = settled(20, 11, seed);
    Sim.inject(sim, sim.width / 2, sim.height / 2);
    sim.bursting = true;
    let mostFull = 0, mostCovered = 0, mostCrystal = 0, worstBooks = 0, seen = new Set();
    const marks = [];
    run(sim, 300, () => {
      if (Math.round(sim.time / DT) % 60) return;           // once a second
      const c = Sim.census(sim), p = Sim.population(sim);
      mostFull = Math.max(mostFull, c.full / p.alive);
      worstBooks = Math.max(worstBooks, Math.abs(books(sim)));
      for (const id in c) if (c[id]) seen.add(id);
      if (sim.time > 70) {                                  // once the opening scatter has thinned out
        mostCovered = Math.max(mostCovered, covered(sim));
        let members = 0;
        for (let i = 0; i < sim.cap; i++) if (!sim.absent[i] && sim.crystal[i] > 0.5) members++;
        mostCrystal = Math.max(mostCrystal, members / sim.cap);
      }
      if (Math.round(sim.time) % 60 === 0) marks.push([sim.grows, sim.sheds, sim.births]);
    });
    assert.ok(mostFull < 0.5, `seed ${seed}: ${Math.round(mostFull * 100)}% were full at once`);
    assert.ok(mostCovered < 0.6, `seed ${seed}: snowflakes reached ${Math.round(mostCovered * 100)}% of the vessel`);
    assert.ok(mostCrystal < 0.3, `seed ${seed}: crystals filled ${Math.round(mostCrystal * 100)}% of the room there is`);
    assert.equal(seen.size, Chem.STATES.length, `seed ${seed}: some states never appeared`);
    assert.ok(worstBooks < 0.5, `seed ${seed}: energy books off by ${worstBooks}`);
    // still growing, shedding and giving birth in every one of the five minutes
    for (let k = 1; k < marks.length; k++) {
      for (let m = 0; m < 3; m++) assert.ok(marks[k][m] > marks[k - 1][m], `seed ${seed}: went quiet in minute ${k}`);
    }
    assert.ok(sim.lost > 0);
  }
});

test('shed layers land nearby as a particle of their own', () => {
  const sim = settled(11, 6.2, 9);
  Sim.inject(sim, 5.5, 3.1, 300, 3);
  const before = sim.births;
  run(sim, 60);
  assert.ok(sim.sheds > 0);
  assert.ok(sim.births > before, 'no shed layers ever landed');
  assert.ok(Math.abs(books(sim)) < 0.5);
});

test('a snowflake is larger the more layers it holds, and they vary', () => {
  const sim = settled(11, 6.2, 11);
  Sim.inject(sim, 5.5, 3.1, 300, 3);
  run(sim, 30);
  const bySize = new Map();
  for (let i = 0; i < sim.cap; i++) {
    if (sim.absent[i] || sim.trans[i]) continue;
    const layers = Chem.STATES[sim.state[i]].layers.length;
    if (!bySize.has(layers)) bySize.set(layers, []);
    bySize.get(layers).push(sim.size[i] / sim.gene[i]);      // size with its own variation divided out
  }
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
  const levels = [...bySize.keys()].sort();
  assert.ok(levels.length >= 2, 'nothing grew');
  for (let k = 1; k < levels.length; k++) assert.ok(mean(bySize.get(levels[k])) > mean(bySize.get(levels[k - 1])));
  const genes = [];
  for (let i = 0; i < sim.cap; i++) if (!sim.absent[i]) genes.push(sim.gene[i]);
  assert.ok(Math.max(...genes) / Math.min(...genes) > 1.4);
});

test('bursts gather on crowded spots and hit them harder', () => {
  const sim = settled(20, 11, 12);
  Sim.inject(sim, sim.width / 2, sim.height / 2);
  sim.bursting = true;
  let seen = null, bursts = 0, crowdAtBurst = 0, crowdAnywhere = 0, samples = 0;
  const power = { sparse: [], dense: [] };
  run(sim, 300, () => {
    crowdAnywhere += Sim.crowd(sim, sim.rand() * sim.width, sim.rand() * sim.height, 0.9); samples++;
    if (sim.lastBurst === seen) return;
    seen = sim.lastBurst; bursts++; crowdAtBurst += seen.dense;
    if (seen.dense >= 3) power.dense.push(seen.q); else if (seen.dense <= 1) power.sparse.push(seen.q);
  });
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
  assert.ok(bursts > 200 && power.dense.length > 20 && power.sparse.length > 5);
  assert.ok(crowdAtBurst / bursts > 2 * crowdAnywhere / samples, 'bursts did not gather on crowds');
  assert.ok(mean(power.dense) > 1.3 * mean(power.sparse), 'bursts were no stronger on crowds');
});

test('crowded snowflakes crystallise, bank heat and pulse it back for longer', () => {
  const sim = settled(20, 11, 16);
  Sim.inject(sim, sim.width / 2, sim.height / 2);
  sim.bursting = true;
  run(sim, 240);
  // members are the crowded ones
  let members = 0, memberCrowd = 0, others = 0, otherCrowd = 0, banked = 0;
  for (let i = 0; i < sim.cap; i++) {
    if (sim.absent[i]) continue;
    const near = Sim.crowd(sim, sim.x[i], sim.y[i], Sim.CRYSTAL_RADIUS) - 1;
    if (sim.crystal[i] > 0.5) { members++; memberCrowd += near; } else if (sim.crystal[i] < 0.05) { others++; otherCrowd += near; }
    banked += sim.bank[i];
  }
  assert.ok(members > 5, 'nothing crystallised');
  assert.ok(memberCrowd / members > otherCrowd / others + 1);
  assert.ok(banked > 0, 'crystals banked nothing');
  // cut the supply: crystals keep putting heat back long after free heat alone would have leaked away
  sim.bursting = false;
  const freeHeat = () => sim.heat.reduce((a, b) => a + b, 0);
  const start = freeHeat();
  run(sim, 20);
  assert.ok(freeHeat() > 3 * start * Math.exp(-Sim.LEAK * 20), 'heat died away as fast as with no crystals');
  assert.ok(Math.abs(books(sim)) < 0.5);
});

test('a crystal that is no longer fed breaks up', () => {
  const sim = settled(20, 11, 16);
  Sim.inject(sim, sim.width / 2, sim.height / 2);
  sim.bursting = true;
  run(sim, 240);
  const count = () => { let n = 0; for (let i = 0; i < sim.cap; i++) if (!sim.absent[i] && sim.crystal[i] > 0.5) n++; return n; };
  const before = count();
  assert.ok(before > 5);
  // drain the vessel every tick, so no crystal is fed however many bursts land
  for (let f = 0; f < 240 / DT; f++) { sim.heat.fill(0); sim.bank.fill(0); Sim.step(sim, DT); }
  assert.ok(count() < 0.35 * before, `${count()} of ${before} members survived with no energy`);
});

test('two close snowflakes kindle a third beside them, and spend their potential doing it', () => {
  const sim = settled(12, 8, 21);
  // clear the vessel and put down one close pair
  Sim.empty(sim);
  const a = Sim.appear(sim, 6, 4, Chem.byId.star, 0.2, true), b = Sim.appear(sim, 6.5, 4, Chem.byId.web, 0.2, true);
  run(sim, 0.5);
  assert.equal(Sim.population(sim).alive, 2);
  assert.equal(sim.potential[a], 1);
  sim.bursting = true;                                       // kindling begins with the reaction
  let third = -1;
  for (let f = 0; f < 8 / DT && third < 0; f++) {
    sim.heat.fill(0);                                        // keep energy out of it
    Sim.step(sim, DT);
    for (let i = 0; i < sim.cap; i++) {
      if (i !== a && i !== b && sim.trans[i] && Math.hypot(sim.x[i] - 6.25, sim.y[i] - 4) < 0.6) third = i;
    }
  }
  assert.ok(third >= 0, 'no third appeared beside the pair');
  // a tight triangle
  assert.ok(Math.abs(Math.hypot(sim.x[third] - sim.x[a], sim.y[third] - sim.y[a]) - 0.44) < 0.01);
  assert.ok(Math.abs(Math.hypot(sim.x[third] - sim.x[b], sim.y[third] - sim.y[b]) - 0.44) < 0.01);
  // the pair is mostly spent, the newcomer starts below where they were, and the three together hold less than the two did
  assert.ok(sim.potential[a] < 0.5 && sim.potential[b] < 0.5);
  assert.ok(sim.potential[third] < 0.7 && sim.potential[third] > 0.5);
  assert.ok(sim.potential[a] + sim.potential[b] + sim.potential[third] < 2);
  // and it is one of the layers its parents carry
  assert.ok(['star', 'web'].includes(Chem.STATES[sim.state[third]].id));
});

test('the vessel has no edges: neighbours, heat and kindling all reach round', () => {
  const sim = settled(12, 8, 21);
  Sim.empty(sim);
  // a close pair either side of the seam: 0.3 apart the short way, 11.7 the long way
  const a = Sim.appear(sim, 0.15, 4, Chem.byId.star, 0.2, true), b = Sim.appear(sim, 11.85, 4, Chem.byId.web, 0.2, true);
  run(sim, 0.5);
  assert.equal(Sim.crowd(sim, 0.05, 4, 0.5), 2);
  assert.equal(Sim.crowd(sim, 11.95, 4, 0.5), 2);
  // the pair kindles a third beside them, across the seam
  sim.bursting = true;
  const round = (d, size) => Math.min(Math.abs(d), size - Math.abs(d));
  let third = -1;
  for (let f = 0; f < 8 / DT && third < 0; f++) {
    sim.heat.fill(0);                                        // keep energy out of it
    Sim.step(sim, DT);
    for (let i = 0; i < sim.cap; i++) {     // something new within reach of the seam, where the pair is
      if (i !== a && i !== b && sim.trans[i] && Math.hypot(round(sim.x[i], sim.width), sim.y[i] - 4) < 0.6) third = i;
    }
  }
  assert.ok(third >= 0, 'no third appeared beside the pair');
  assert.equal(sim.kindled, 1);
  for (const parent of [a, b]) {
    const d = Math.hypot(round(sim.x[third] - sim.x[parent], sim.width), round(sim.y[third] - sim.y[parent], sim.height));
    assert.ok(Math.abs(d - 0.44) < 0.01, `the third is ${d.toFixed(2)} from a parent`);
  }
  assert.ok(sim.x[third] >= 0 && sim.x[third] <= sim.width);
  // heat poured in at one edge is felt just across it, and spreads on round
  sim.bursting = false;
  sim.heat.fill(0);
  Sim.inject(sim, 0.1, 4, 20, 0.5);
  const cell = (x, y) => sim.heat[Math.floor(y / Sim.CELL) * sim.gw + Math.floor(x / Sim.CELL)];
  assert.ok(cell(11.9, 4) > 1, 'heat did not land across the edge');
  assert.equal(cell(9.1, 4), 0);
  run(sim, 2);
  assert.ok(cell(9.1, 4) > 0, 'heat did not spread round the edge');
});

test('uneven terrain: open water and fertile patches, and regions where everything runs larger', () => {
  const sim = Sim.create(100, 56, 5, true);
  // the terrain wraps round with the vessel
  assert.ok(Math.abs(sim.fertile(3, 7) - sim.fertile(3 + sim.width, 7 - sim.height)) < 1e-6);
  assert.ok(Math.abs(sim.scaleAt(0.01, 20) - sim.scaleAt(sim.width - 0.01, 20)) < 0.05);
  const fertile = [], scale = [];
  for (let y = 0.5; y < sim.height; y++) for (let x = 0.5; x < sim.width; x++) { fertile.push(sim.fertile(x, y)); scale.push(sim.scaleAt(x, y)); }
  const share = test => fertile.filter(test).length / fertile.length;
  assert.ok(share(v => v < 0.1) > 0.25 && share(v => v > 0.9) > 0.25, 'not both open water and fertile ground');
  scale.sort((p, q) => p - q);
  assert.ok(scale[0] < 0.8 && scale[scale.length >> 1] < 1.1 && scale[scale.length - 1] > 1.9, 'scale does not vary enough');

  Sim.warm(sim, 300);              // skip five minutes ahead
  assert.ok(Math.abs(books(sim)) < 2);

  // life keeps to the fertile ground
  let onFertile = 0, onWater = 0, small = [], large = [];
  const alive = [];
  for (let i = 0; i < sim.cap; i++) {
    if (sim.absent[i]) continue;
    alive.push(i);
    const ground = sim.fertile(sim.x[i], sim.y[i]);
    if (ground > 0.9) onFertile++; else if (ground < 0.1) onWater++;
    // compare like with like: single layers only
    if (Chem.STATES[sim.state[i]].layers.length === 1) (sim.scale[i] > 1.5 ? large : sim.scale[i] < 0.9 ? small : []).push(sim.size[i]);
  }
  assert.ok(alive.length > 300 && alive.length < 0.4 * sim.cap);
  assert.ok(onFertile / share(v => v > 0.9) > 5 * onWater / share(v => v < 0.1), 'open water is as busy as fertile ground');
  const mean = xs => xs.reduce((p, q) => p + q, 0) / xs.length;
  assert.ok(small.length > 20 && large.length > 5);
  assert.ok(mean(large) > 1.6 * mean(small), 'snowflakes are no larger where things run larger');

  // and the structures on it come in very different sizes: join up every
  // snowflake with its close neighbours and count the groups
  const group = new Map(alive.map(i => [i, i]));
  const find = i => { while (group.get(i) !== i) { group.set(i, group.get(group.get(i))); i = group.get(i); } return i; };
  for (const i of alive) {
    for (const j of Sim.gather(sim, sim.x[i], sim.y[i], 0.75 * sim.scale[i]).slice()) if (!sim.absent[j]) group.set(find(i), find(j));
  }
  const sizes = new Map();
  for (const i of alive) sizes.set(find(i), (sizes.get(find(i)) || 0) + 1);
  const structures = [...sizes.values()].filter(n => n >= 3).sort((p, q) => q - p);
  assert.ok(structures.length >= 8, `only ${structures.length} structures`);
  assert.ok(structures[0] >= 5 * structures[structures.length >> 1], `largest ${structures[0]}, typical ${structures[structures.length >> 1]}`);
});

test('skipping ahead in long steps gives a vessel like one watched for as long', () => {
  // bursts arrive at the same rate however long the step
  const count = dt => {
    const sim = Sim.create(100, 56, 9);
    Sim.empty(sim); sim.emerging = false; sim.bursting = true;
    for (let t = 0; t < 20; t += dt) Sim.step(sim, dt);
    return sim.bursts;
  };
  const expected = Sim.BURST_HZ * 100 * 56 * 20, fine = count(DT), coarse = count(0.2);
  assert.ok(Math.abs(fine - expected) < 0.12 * expected, `${fine} bursts in fine steps, expected about ${expected}`);
  assert.ok(Math.abs(coarse - expected) < 0.12 * expected, `${coarse} bursts in long steps, expected about ${expected}`);

  // a one-screen vessel after four minutes, watched and skipped: the same kind of place
  const tally = sim => {
    let members = 0;
    for (let i = 0; i < sim.cap; i++) if (!sim.absent[i] && sim.crystal[i] > 0.5) members++;
    return { ...Sim.population(sim), members };
  };
  const watched = [], skipped = [];
  for (let seed = 40; seed < 46; seed++) {
    const a = settled(20, 11, seed);
    Sim.ignite(a); run(a, 240); watched.push(tally(a));
    const b = Sim.create(20, 11, seed);
    Sim.warm(b, 240); skipped.push(tally(b));
    assert.ok(Math.abs(books(b)) < 0.5);
    assert.equal(b.emerging, false); assert.equal(b.bursting, true);
  }
  const mean = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0) / rows.length;
  assert.ok(mean(skipped, 'alive') > 0.4 * mean(watched, 'alive') && mean(skipped, 'alive') < 2 * mean(watched, 'alive'),
    `${mean(skipped, 'alive')} snowflakes skipped, ${mean(watched, 'alive')} watched`);
  assert.ok(mean(skipped, 'members') > 5, 'nothing crystallised while skipping ahead');
  assert.ok(Math.abs(mean(skipped, 'meanLayers') - mean(watched, 'meanLayers')) < 0.35);
});

test('a packed start is rock: fertile ground solid with snowflakes, which holds together and keeps reacting', () => {
  const terrain = { patch: 34, water: 0.75, shore: 0.03, rough: 0.3, region: 40, scale: [1.2, 2.1], skew: 1.5, lively: 4, packed: true, hold: 1 };
  const sim = Sim.create(120, 80, 4, terrain);
  // no opening: it is all there at once, every state, already reacting
  assert.equal(sim.emerging, false); assert.equal(sim.bursting, true);
  const start = Sim.population(sim);
  assert.ok(start.alive > 1500, `only ${start.alive} snowflakes`);
  assert.ok(Object.values(Sim.census(sim)).every(n => n > 0), 'not every state is there from the start');
  assert.ok(Math.abs(books(sim)) < 1);
  // on the rock they are packed far more closely than anything the open reaction reaches; the water is empty
  const density = () => {
    let rock = 0, water = 0, rockArea = 0, waterArea = 0;
    for (let y = 0.25; y < sim.height; y += 0.5) for (let x = 0.25; x < sim.width; x += 0.5) {
      const ground = sim.fertile(x, y);
      if (ground > 0.99) rockArea += 0.25; else if (ground < 0.01) waterArea += 0.25;
    }
    for (let i = 0; i < sim.cap; i++) {
      if (sim.absent[i]) continue;
      if (sim.ground[i] > 0.99) rock++; else if (sim.ground[i] < 0.01) water++;
    }
    return { rock: rock / rockArea, water: water / waterArea };
  };
  assert.ok(density().rock > 1 && density().water < 0.01);
  // five minutes on, with far too little energy to feed it all, it is still rock...
  Sim.warm(sim, 300);
  const later = Sim.population(sim);
  assert.ok(later.alive > 0.9 * start.alive, `${later.alive} left of ${start.alive}`);
  assert.ok(later.alive < 2.5 * start.alive);
  assert.ok(density().rock > 1 && density().water < 0.2);
  // ...and the reaction is running through it
  assert.ok(later.busy > 0.03 * later.alive, `only ${later.busy} of ${later.alive} changing`);
  assert.ok(sim.grows > 500 && sim.sheds > 500);
  assert.ok(Math.abs(books(sim)) < 3);
  // the same vessel without `hold` wears away
  const loose = Sim.create(120, 80, 4, { ...terrain, hold: 0, lively: 1.5 });
  Sim.warm(loose, 300);
  assert.ok(Sim.population(loose).alive < 0.6 * start.alive, 'rock that does not hold did not wear away');
});
