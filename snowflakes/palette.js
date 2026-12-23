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
    // the sea: blues from navy to ice, and whites
    ocean: scheme({ water: '#0a5a9c', burst: '#0b3d73', lattice: '#7cc4dc', web: '#1f86c9', star: '#cfe6f5', corona: '#eef7fb',
                    lit: '#e6f4ff', shade: '#021a3a', shadow: '#7f8fb0', spark: '#dff6ff' }),
    // the colours of the drawing: green water, greens, purples and yellow
    drawing: { water: drawn.burst, ...drawn, lit: [230, 255, 230], shade: [0, 43, 8], shadow: [143, 135, 168], spark: [252, 245, 133] },
  };
  const KEEP = 'snowflakes.palette';
  const colours = {}, listeners = [];
  let current = 'ocean';

  const tell = () => { for (const fn of listeners) fn(); };
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ current, colours })); } catch (e) { /* not allowed here: fine */ } };

  function use(name) {
    current = name;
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

  use('ocean');
  try {
    const kept = JSON.parse(localStorage.getItem(KEEP) || 'null');
    if (kept && kept.colours) {
      for (const [part] of PARTS) if (Array.isArray(kept.colours[part])) colours[part] = kept.colours[part].slice(0, 3).map(Number);
      current = kept.current || 'your own';
    }
  } catch (e) { /* nothing kept, or not allowed */ }

  return { PARTS, SCHEMES, colours, use, set, text, hex: part => toHex(colours[part]), on: fn => listeners.push(fn),
           get current() { return current; } };
})();
