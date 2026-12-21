'use strict';
// The chemistry of the snowflakes.
//
// A snowflake is a stack of drawn layers. A STATE is one particular stack; a
// TRANSITION adds layers (positive: they grow from the centre outwards) or
// removes them (negative: they retreat from the outside in).
//
// Every state has a REST ENERGY E — the energy stored in it. A single layer is
// the ground and stores nothing; every layer on top is energy the particle
// took out of its surroundings and now holds. Every edge of the map has an
// ACTIVATION ENERGY Ea, the hill between its two states:
//
//                ‡  <- transition state, Ea above the higher state
//               / \
//        high _/   \        growing (positive): over the hill, and it must
//                   \                           find `stored` in the heat around it
//                    \_ low  shedding (negative): over the same hill, and it
//                                                 gives back EFFICIENCY x stored
//
// So a complex snowflake is a charged one. Heat makes particles grow; when one
// sheds a layer the energy it gives back can tip its neighbours over their own
// small hills, and a whole charged patch can collapse in a chain. Because a
// shed layer returns only part of what it took (and stored energy slowly
// decays on its own), energy only ever drains: nothing stays at the top
// without being fed. Units are arbitrary: "q".
//
// Plain script: works from file:// in the browser and under node.

const Chem = (() => {
  // Bottom -> top of the stack, as drawn on the sheet.
  const LAYERS = ['corona', 'burst', 'lattice', 'web', 'star'];

  // name: [display name, layers, rest energy E]
  const STATE_DEFS = {
    burst:   ['Burst',     ['burst'],                                     0.0],
    lattice: ['Lattice',   ['lattice'],                                   0.0],
    corona:  ['Corona',    ['corona'],                                    0.5],
    web:     ['Web',       ['web'],                                       0.0],
    star:    ['Star',      ['star'],                                      0.0],
    green:   ['Evergreen', ['burst', 'lattice'],                          2.5],
    purple:  ['Amethyst',  ['web', 'star'],                               2.5],
    meadow:  ['Meadow',    ['corona', 'burst', 'lattice'],                5.0],
    orchid:  ['Orchid',    ['burst', 'lattice', 'web', 'star'],           5.5],
    dusk:    ['Dusk',      ['corona', 'web', 'star'],                     5.0],
    full:    ['Snowflake', ['corona', 'burst', 'lattice', 'web', 'star'], 8.0],
  };

  // [low state, high state, activation energy Ea: the hill seen from the high state]
  const EDGE_DEFS = [
    ['burst',   'green',  1.0],
    ['lattice', 'green',  1.2],
    ['web',     'purple', 1.1],
    ['star',    'purple', 1.4],
    ['corona',  'meadow', 1.5],
    ['corona',  'dusk',   1.8],
    ['green',   'meadow', 1.2],
    ['green',   'orchid', 1.6],
    ['purple',  'orchid', 1.5],
    ['purple',  'dusk',   1.3],
    ['meadow',  'full',   1.4],
    ['orchid',  'full',   1.0],
    ['dusk',    'full',   1.3],
  ];

  // A few named progressions through the map, simplest -> most complex.
  const SERIES = [
    { name: 'Evergreen', path: ['burst', 'green', 'meadow', 'full'] },
    { name: 'Amethyst',  path: ['star', 'purple', 'dusk', 'full'] },
    { name: 'Corona',    path: ['corona', 'meadow', 'full'] },
    { name: 'Twin',      path: ['lattice', 'green', 'orchid', 'full'] },
    { name: 'Nightfall', path: ['web', 'purple', 'orchid', 'full'] },
  ];

  // Kinetics.
  const MIN_FULL_SECONDS = 3;                    // simplest -> full can never be faster
  const LAYER_SECONDS = MIN_FULL_SECONDS / (LAYERS.length - 1);  // one layer in or out
  const ATTEMPT_HZ = 1.2;                          // how often a ready state tries the hill
  const HEAT_CAPACITY = 1.5;                     // q of heat per unit of temperature
  const EFFICIENCY = 0.85;                       // share of stored energy a shed layer gives back
  const DECAY_HZ = 0.05;                         // how often a full snowflake sheds unprompted

  const STATES = Object.keys(STATE_DEFS).map((id, index) => {
    const [name, layers, E] = STATE_DEFS[id];
    return { id, index, name, layers, E, mask: layers.reduce((m, l) => m | (1 << LAYERS.indexOf(l)), 0), out: [] };
  });
  const byId = Object.fromEntries(STATES.map(s => [s.id, s]));
  const LOW_STATES = STATES.filter(s => s.layers.length === 1);
  const TOP = byId.full;

  const popcount = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };

  // Each edge becomes two directed transitions.
  const TRANSITIONS = [];
  const EDGES = EDGE_DEFS.map(([lowId, highId, Ea]) => {
    const low = byId[lowId], high = byId[highId];
    if ((low.mask & high.mask) !== low.mask) throw new Error(`${lowId} is not contained in ${highId}`);
    const stored = high.E - low.E;
    if (stored <= 0) throw new Error(`${highId} must store more than ${lowId}`);
    const seconds = popcount(low.mask ^ high.mask) * LAYER_SECONDS;
    // `stored` is what the particle holds; `heat` is what its square gains
    const fwd = { from: low,  to: high, sign: +1, barrier: Ea,          stored: +stored, heat: -stored, seconds };
    const rev = { from: high, to: low,  sign: -1, barrier: Ea,          stored: -stored, heat: +stored * EFFICIENCY, seconds };
    low.out.push(fwd); high.out.push(rev);
    TRANSITIONS.push(fwd, rev);
    return { low, high, Ea, stored, fwd, rev };
  });
  for (const s of STATES) s.sheds = s.out.filter(t => t.sign < 0).length;

  // Attempts per second that succeed at temperature T. Arrhenius over the
  // hill, plus — for shedding only — the slow decay of stored energy, which
  // needs no heat at all and is faster in proportion to what a state holds.
  function rate(transition, T) {
    let r = T > 1e-6 ? ATTEMPT_HZ * Math.exp(-transition.barrier / T) : 0;
    if (transition.sign < 0) r += DECAY_HZ * transition.from.E / TOP.E / transition.from.sheds;
    return r;
  }

  // The map as a Markdown table (node chemistry.js prints it for the README).
  function table() {
    const rows = ['| Positive transition | Layers in | Ea | Stores | Barrier to grow | Barrier to shed | Shedding gives back | Seconds |', '|---|---|---|---|---|---|---|---|'];
    for (const e of EDGES) {
      const added = e.high.layers.filter(l => !e.low.layers.includes(l)).join(' + ');
      rows.push(`| ${e.low.name} → ${e.high.name} | ${added} | ${e.Ea.toFixed(1)} | ${e.stored.toFixed(1)} | ${e.fwd.barrier.toFixed(1)} | ${e.rev.barrier.toFixed(1)} | ${e.rev.heat.toFixed(2)} | ${e.fwd.seconds.toFixed(2)} |`);
    }
    return rows.join('\n');
  }

  return { LAYERS, STATES, EDGES, TRANSITIONS, SERIES, LOW_STATES, TOP, byId,
           MIN_FULL_SECONDS, LAYER_SECONDS, ATTEMPT_HZ, HEAT_CAPACITY, EFFICIENCY, DECAY_HZ, rate, table };
})();

if (typeof module !== 'undefined') {
  module.exports = Chem;
  if (require.main === module) {
    console.log('| State | Layers | Rest energy E |\n|---|---|---|');
    for (const s of Chem.STATES) console.log(`| ${s.name} | ${s.layers.join(' + ')} | ${s.E.toFixed(1)} |`);
    console.log('\n' + Chem.table());
  }
}
