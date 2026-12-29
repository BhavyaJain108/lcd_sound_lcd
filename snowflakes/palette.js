'use strict';
// The base colours of the world, in one place.
//
// A colour here is the deepest grain of its kind: it is what the static shows
// before its grains pale towards white. Snowflakes are drawn in a darker
// shade of their layers' colours, and anything else that needs a colour (the
// state map) derives it from these.
//
//   water     the sea floor (a very dark silver: a dark, grey floor is drawn as metal, see FLOOR in render.js)
//   corona, burst, lattice, web, star    the five layers: the floor's own silver carried on up, from graphite to near white
//             (no colour of their own: the colour is what the blooms bring)
//   lit, shade    grains on an edge of the ground that faces the light, or faces away
//   shadow    what a white grain becomes in the shadow under a layer (shadows multiply)
//   spark     the fringe and forks of an arc (its channel is white)
//
// Corals burst in the colour schemes of the reels: every gradient in
// gradients.js whose name starts with "reel " (see tools/extract_reels.py).

const Palette = (() => {
  const fromHex = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
  const colours = Object.fromEntries(Object.entries({
    water: '#15181d', burst: '#2b2f36', web: '#596069', lattice: '#8b929c', star: '#c2c7ce', corona: '#eceef1',
    lit: '#f2f5fa', shade: '#020304', shadow: '#84878e', spark: '#fff1d6',
  }).map(([part, hex]) => [part, fromHex(hex)]));
  const blooms = GRADIENTS.filter(g => g.name.startsWith('reel ')).map(g => g.name);
  return { colours, blooms: () => blooms };
})();

if (typeof module !== 'undefined') module.exports = Palette;
