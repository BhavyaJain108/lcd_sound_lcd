'use strict';
// Run with:  node --test snowflakes/tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const Chem = require('../chemistry.js');
const Sim = require('../sim.js');

const DT = 1 / 60;

function run(sim, seconds, each) {
  for (let f = 0; f < seconds / DT; f++) { Sim.step(sim, DT); if (each) each(); }
}

test('the map is a consistent energy landscape', () => {
  assert.equal(Chem.GROUND.E, 0);
  for (const e of Chem.EDGES) {
    assert.ok(e.released > 0, `${e.low.id} -> ${e.high.id} should give energy off`);
    assert.ok(e.Ea > 0);
    assert.equal(e.rev.barrier, e.Ea + e.released);
    assert.equal(e.fwd.dE, -e.rev.dE);
  }
  // every state can reach the full snowflake by positive transitions alone
  const reaches = s => s === Chem.GROUND || s.out.some(t => t.sign > 0 && reaches(t.to));
  for (const s of Chem.STATES) assert.ok(reaches(s), `${s.id} is a dead end`);
  for (const series of Chem.SERIES) {
    for (let k = 1; k < series.path.length; k++) {
      const from = Chem.byId[series.path[k - 1]], to = Chem.byId[series.path[k]];
      assert.ok(from.out.some(t => t.to === to && t.sign > 0), `${series.name}: no step ${from.id} -> ${to.id}`);
    }
  }
});

test('simplest to most complex takes at least 3 seconds on every path', () => {
  const fastest = s => s === Chem.GROUND ? 0
    : Math.min(...s.out.filter(t => t.sign > 0).map(t => t.seconds + fastest(t.to)));
  for (const s of Chem.LOW_STATES) assert.ok(fastest(s) >= Chem.MIN_FULL_SECONDS - 1e-9, s.id);
});

// let every low state appear before the chemistry is tested
function settled(cols, rows, seed) {
  const sim = Sim.create(cols, rows, seed);
  run(sim, Sim.EMERGE_SECONDS + 4);
  assert.equal(sim.emerging, false);
  return sim;
}

test('the vessel starts empty and a low state appears in every square', () => {
  const sim = Sim.create(9, 6, 3);
  assert.ok(sim.absent.every(a => a === 1));
  assert.equal(Object.values(Sim.census(sim)).reduce((a, b) => a + b), 0);
  run(sim, Sim.EMERGE_SECONDS + 4);
  assert.ok(sim.absent.every(a => a === 0));
  for (let i = 0; i < sim.n; i++) assert.equal(Chem.STATES[sim.state[i]].layers.length, 1);
});

test('a cold vessel of low states does nothing until energy arrives', () => {
  const sim = settled(9, 6, 3);
  const before = Array.from(sim.state);
  run(sim, 10);
  assert.deepEqual(Array.from(sim.state), before);
});

test('one spark in the centre sets off a chain reaction that fills the vessel', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const sim = settled(15, 9, seed);
    const start = Sim.totalEnergy(sim);
    Sim.inject(sim, 7, 4);
    let firstFull = null, worstDrift = 0;
    run(sim, 90, () => {
      if (firstFull === null && Sim.census(sim).full > 0) firstFull = sim.time;
      // heat + locked-in energy + what leaked away always adds up to what went in
      worstDrift = Math.max(worstDrift, Math.abs(Sim.totalEnergy(sim) + sim.leaked - start - sim.injected));
    });
    assert.ok(firstFull >= Chem.MIN_FULL_SECONDS, `seed ${seed}: full after only ${firstFull}s`);
    assert.equal(Sim.census(sim).full, sim.n, `seed ${seed}: reaction fizzled`);
    assert.ok(worstDrift < 0.05, `seed ${seed}: energy drifted by ${worstDrift}`);
    // far more came out of the particles than the spark put in
    assert.ok(sim.given - sim.taken > 10 * sim.injected);
  }
});

test('the pump empties the vessel, then cold low states appear again', () => {
  const sim = settled(9, 6, 7);
  Sim.inject(sim, 4, 2.5);
  run(sim, 60);
  assert.equal(Sim.census(sim).full, sim.n);
  Sim.pump(sim);
  let sawEmpty = false;
  run(sim, 20, () => { if (sim.absent.every(a => a === 1)) sawEmpty = true; });
  assert.ok(sawEmpty, 'the vessel never emptied');
  assert.equal(sim.pumping, false);
  assert.equal(sim.emerging, false);
  for (let i = 0; i < sim.n; i++) {
    assert.equal(sim.absent[i], 0);
    assert.equal(Chem.STATES[sim.state[i]].layers.length, 1);
    assert.equal(sim.heat[i], 0);
  }
});
