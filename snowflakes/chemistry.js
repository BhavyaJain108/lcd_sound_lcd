'use strict';
// The chemistry of the snowflakes.
//
// A snowflake is a stack of drawn layers. A STATE is one particular stack; a
// TRANSITION adds layers (positive: they grow from the centre outwards) or
// removes them (negative: they retreat from the outside in).
//
// Every state has a REST ENERGY E — the potential energy locked in it. Low
// states (a single layer) are metastable and sit high; the full snowflake is
// the ground state at 0. Every edge of the map has an ACTIVATION ENERGY Ea,
// the hill between its two states:
//
//          ‡  <- transition state, at E(low) + Ea
//         / \
//   low _/   \            forward barrier  = Ea
//             \           energy released  = E(low) - E(high)
//              \_ high    reverse barrier  = Ea + energy released
//
// Going forward (positive) gives off energy to the surroundings; going back
// (negative) must take that much energy in. Units are arbitrary: "q".
//
// Plain script: works from file:// in the browser and under node.

const Chem = (() => {
  // Bottom -> top of the stack, as drawn on the sheet.
  const LAYERS = ['corona', 'burst', 'lattice', 'web', 'star'];

  // name: [display name, layers, rest energy E]
  const STATE_DEFS = {
    burst:   ['Burst',     ['burst'],                                     9.0],
    lattice: ['Lattice',   ['lattice'],                                   9.0],
    corona:  ['Corona',    ['corona'],                                    8.0],
    web:     ['Web',       ['web'],                                      10.0],
    star:    ['Star',      ['star'],                                     10.0],
    green:   ['Evergreen', ['burst', 'lattice'],                          5.5],
    purple:  ['Amethyst',  ['web', 'star'],                               6.0],
    meadow:  ['Meadow',    ['corona', 'burst', 'lattice'],                3.0],
    orchid:  ['Orchid',    ['burst', 'lattice', 'web', 'star'],           2.5],
    dusk:    ['Dusk',      ['corona', 'web', 'star'],                     3.5],
    full:    ['Snowflake', ['corona', 'burst', 'lattice', 'web', 'star'], 0.0],
  };

  // [low state, high state, activation energy Ea of the positive direction]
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
  const ATTEMPT_HZ = 3;                          // how often a ready state tries the hill
  const HEAT_CAPACITY = 2.5;                     // q of heat per unit of temperature

  const STATES = Object.keys(STATE_DEFS).map((id, index) => {
    const [name, layers, E] = STATE_DEFS[id];
    return { id, index, name, layers, E, mask: layers.reduce((m, l) => m | (1 << LAYERS.indexOf(l)), 0), out: [] };
  });
  const byId = Object.fromEntries(STATES.map(s => [s.id, s]));
  const LOW_STATES = STATES.filter(s => s.layers.length === 1);
  const GROUND = byId.full;

  const popcount = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };

  // Each edge becomes two directed transitions.
  const TRANSITIONS = [];
  const EDGES = EDGE_DEFS.map(([lowId, highId, Ea]) => {
    const low = byId[lowId], high = byId[highId];
    if ((low.mask & high.mask) !== low.mask) throw new Error(`${lowId} is not contained in ${highId}`);
    const released = low.E - high.E;
    const seconds = popcount(low.mask ^ high.mask) * LAYER_SECONDS;
    const fwd = { from: low,  to: high, sign: +1, barrier: Ea,            dE: -released, seconds };
    const rev = { from: high, to: low,  sign: -1, barrier: Ea + released, dE: +released, seconds };
    low.out.push(fwd); high.out.push(rev);
    TRANSITIONS.push(fwd, rev);
    return { low, high, Ea, released, fwd, rev };
  });

  // Arrhenius: attempts per second that make it over the hill at temperature T.
  function rate(transition, T) {
    return T > 1e-6 ? ATTEMPT_HZ * Math.exp(-transition.barrier / T) : 0;
  }

  // The map as a Markdown table (node chemistry.js prints it for the README).
  function table() {
    const rows = ['| Positive transition | Layers in | Ea | Gives off | Reverse barrier | Seconds |', '|---|---|---|---|---|---|'];
    for (const e of EDGES) {
      const added = e.high.layers.filter(l => !e.low.layers.includes(l)).join(' + ');
      rows.push(`| ${e.low.name} → ${e.high.name} | ${added} | ${e.Ea.toFixed(1)} | ${e.released.toFixed(1)} | ${e.rev.barrier.toFixed(1)} | ${e.fwd.seconds.toFixed(2)} |`);
    }
    return rows.join('\n');
  }

  return { LAYERS, STATES, EDGES, TRANSITIONS, SERIES, LOW_STATES, GROUND, byId,
           MIN_FULL_SECONDS, LAYER_SECONDS, ATTEMPT_HZ, HEAT_CAPACITY, rate, table };
})();

if (typeof module !== 'undefined') {
  module.exports = Chem;
  if (require.main === module) {
    console.log('| State | Layers | Rest energy E |\n|---|---|---|');
    for (const s of Chem.STATES) console.log(`| ${s.name} | ${s.layers.join(' + ')} | ${s.E.toFixed(1)} |`);
    console.log('\n' + Chem.table());
  }
}
