'use strict';
// The base colours of the world, in one place, changeable while it runs.
//
// A colour here is the deepest grain of its kind: what you pick is what the
// static shows before its grains pale towards white. Snowflakes are drawn in
// a darker shade of their layers' colours, and anything else that needs a
// colour (the map, the creatures, the currents) derives it from these.
//
//   water     the open water and the ground under it
//   corona, burst, lattice, web, star    the five layers
//   lit, shade    grains on an edge of the ground that faces the light, or faces away
//   shadow    what a white grain becomes in the shadow under a layer (shadows multiply)
//   spark     the fringe and forks of an arc (its channel is white)
//
// Each scheme also names the gradients its corals burst in (see BLOOMS).
//
// Palette.use('ocean') switches to a named scheme; Palette.set('water', '#0a5a9c')
// changes one colour; Palette.on(fn) is told after every change. The choice
// is kept for next time where the browser allows it.

const Palette = (() => {
  const PARTS = [
    ['water', 'Water'], ['burst', 'Layer: burst'], ['lattice', 'Layer: lattice'], ['web', 'Layer: web'],
    ['star', 'Layer: star'], ['corona', 'Layer: ring of stars'],
    ['lit', 'Ground edge: lit'], ['shade', 'Ground edge: shaded'], ['shadow', 'Shadow under layers'], ['spark', 'Arcs'],
  ];
  // an ink of the drawing, deepened: how the first scheme's colours were arrived at
  const deepen = rgb => {
    const grey = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    return rgb.map(c => Math.round(Math.max(0, Math.min(255, (grey + (c - grey) * 1.7) * 0.86))));
  };
  const drawn = Object.fromEntries(Object.entries(Shapes.RGB).map(([name, rgb]) => [name, deepen(rgb)]));
  const fromHex = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
  const toHex = rgb => '#' + rgb.map(c => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('');
  const scheme = hexes => Object.fromEntries(Object.entries(hexes).map(([name, hex]) => [name, fromHex(hex)]));

  const SCHEMES = {
    // a reef: the sea's blues and whites, with corals that burst in warm colours
    reef: scheme({ water: '#08608f', burst: '#0b3d73', lattice: '#7cc4dc', web: '#1f86c9', star: '#cfe6f5', corona: '#eef7fb',
                   lit: '#e6f4ff', shade: '#021a3a', shadow: '#7f8fb0', spark: '#fff1d6' }),
    // the sea alone: blues from navy to ice, and whites; the corals burst in sea colours too
    ocean: scheme({ water: '#0a5a9c', burst: '#0b3d73', lattice: '#7cc4dc', web: '#1f86c9', star: '#cfe6f5', corona: '#eef7fb',
                    lit: '#e6f4ff', shade: '#021a3a', shadow: '#7f8fb0', spark: '#dff6ff' }),
    // deep water: nearly black blue, dim rock, and corals that glow
    deep: scheme({ water: '#041c3a', burst: '#0a2a52', lattice: '#2f6f9e', web: '#16508a', star: '#9fc4e0', corona: '#d9ecf7',
                   lit: '#bfe0ff', shade: '#00060f', shadow: '#5a6a94', spark: '#aef5ff' }),
    // a lagoon: turquoise shallows over sand
    lagoon: scheme({ water: '#0f8f9c', burst: '#0a5f6e', lattice: '#bfeee6', web: '#3fb8b0', star: '#f1efe0', corona: '#f7e3b0',
                     lit: '#f4fff8', shade: '#053840', shadow: '#7fa3a8', spark: '#fff3c4' }),
    // the reef's colours, with corals that burst in the colour schemes of the reels (see tools/extract_reels.py)
    // (its floor is a very dark silver: a dark, grey floor is drawn as metal, see FLOOR in render.js)
    reels: scheme({ water: '#15181d', burst: '#0b3d73', lattice: '#7cc4dc', web: '#1f86c9', star: '#cfe6f5', corona: '#eef7fb',
                    lit: '#f2f5fa', shade: '#020304', shadow: '#7f8fb0', spark: '#fff1d6' }),
    // the colours of the drawing: green water, greens, purples and yellow
    drawing: { water: drawn.burst, ...drawn, lit: [230, 255, 230], shade: [0, 43, 8], shadow: [143, 135, 168], spark: [252, 245, 133] },
  };
  // the gradients (gradients.js) each scheme's corals burst in
  const BLOOMS = {
    reels: GRADIENTS.filter(g => g.name.startsWith('reel ')).map(g => g.name),      // every reel's scheme
    reef: ['coral', 'anemone', 'sea fan', 'ember', 'print 1', 'print 2', 'print 3', 'print 4', 'print 5', 'print 6', 'print 7'],
    ocean: ['lagoon', 'glow'],
    deep: ['glow', 'ember', 'anemone'],
    lagoon: ['coral', 'sea fan', 'saved 1', 'saved 3'],
    drawing: ['saved 1', 'saved 2', 'saved 3', 'saved 4', 'saved 5', 'saved 6', 'saved 7', 'saved 8'],
  };
  const KEEP = 'snowflakes.palette';
  const colours = {}, listeners = [];
  let current = 'reels', based = 'reels';      // `based`: the scheme last chosen whole, whose corals still apply after a colour is changed

  const tell = () => { for (const fn of listeners) fn(); };
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ current, based, colours })); } catch (e) { /* not allowed here: fine */ } };

  function use(name) {
    current = based = name;
    for (const [part] of PARTS) colours[part] = SCHEMES[name][part].slice();
    keep(); tell();
  }
  function set(part, colour) {
    colours[part] = typeof colour === 'string' ? fromHex(colour) : colour.slice(0, 3);
    current = 'your own';
    keep(); tell();
  }
  // every colour as text, to copy somewhere or hand back
  const text = () => PARTS.map(([part]) => `${part} ${toHex(colours[part])}`).join('  ');

  use('reels');
  try {
    const kept = JSON.parse(localStorage.getItem(KEEP) || 'null');
    if (kept && kept.colours) {
      for (const [part] of PARTS) if (Array.isArray(kept.colours[part])) colours[part] = kept.colours[part].slice(0, 3).map(Number);
      current = kept.current || 'your own';
      if (BLOOMS[kept.based]) based = kept.based;
      if (kept.current === 'reef') use('reels');          // the old default, never changed: move on to the new one
      else if (SCHEMES[kept.current]) use(kept.current);  // a scheme chosen whole: as it is defined now, not as it was when kept
    }
  } catch (e) { /* nothing kept, or not allowed */ }

  return { PARTS, SCHEMES, BLOOMS, blooms: () => BLOOMS[based], colours, use, set, text, hex: part => toHex(colours[part]), on: fn => listeners.push(fn),
           get current() { return current; } };
})();
