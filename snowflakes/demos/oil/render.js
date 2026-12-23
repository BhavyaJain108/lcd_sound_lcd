'use strict';
// DEMO COPY of ../../render.js, frozen, with one addition: a gradient that
// wells out of EVERY snowflake like OIL: slowly, in a thick film that runs
// down each one's layers, folds and marbles, with the gradient repeated
// across it (search for "oil"). Everything else is as in the main page.
// Drawing, in WebGL2. Three things live here:
//
//   1. the STATIC — the voter-model churn from the interplanetary repo, run on
//      the GPU so every screen pixel is its own grain. Each frame a pixel may
//      steal the colour of a random pixel nearby, or be re-seeded from the
//      particle nearest to it. Seeds run from the layer's colour through
//      lighter pastels to white — never darker — and whiter where it is hot.
//   2. the SNOWFLAKES — made of the same grain as the static, one screen pixel
//      per grain, in deeper colour so the shapes read, with fuzzy edges. Each
//      layer's opacity becomes a height map and that a normal map, so ONE
//      light can pale the grains on the side facing it. The light is sunlight
//      through rippling water: bright threads drift across, but they show only
//      where they cross a snowflake — the bare static does not catch them.
//      Layers are stacked in TIERS: every snowflake's lowest layer lies on the
//      surface, its next stands one tier up, and so on. Each tier throws a
//      shadow, of grains, down and to the right on everything below it: the
//      water, lower layers of the same snowflake, and lower neighbours. So a
//      snowflake of many layers stands out of the screen above its neighbours.
//      The GROUND is not flat either, though it is one green at every depth.
//      Most of it is the floor: the lowest, most stable level. Towards the
//      rock it rises in steps, and here and there on the floor it drops into
//      a pit. Those steps are shaped by snowflakes that are never seen: each
//      layer of one raises (or, in a pit, lowers) the ground under its
//      outline by a level. They are drawn into a height buffer, and only
//      the EDGES between levels show: grains on an edge that faces the light
//      go pale, grains on one facing away go dark. They never change, so they
//      are laid out once and the GPU places them each frame.
//   3. the STATE MAP — every state, the energy it stores, every transition.
//
// The screen is a CAMERA over a vessel much larger than it shows, and the
// camera floats. The static is kept per screen pixel, so each frame it is
// slid by however many whole pixels the surface moved underneath, and the
// strip that comes into view is seeded fresh. The vessel wraps round, so the
// camera can keep going for ever. The camera can also ZOOM: the static is then
// stretched or shrunk about the same point as everything else, and its churn
// makes the stretched grains fine again within a moment.
//
// The layers come from shapes.js (the formalised drawings) or, on request,
// from the hand-drawn cut-outs in layers.js.

const Render = (() => {
  const STEAL = 0.30;         // chance a static pixel copies a neighbour, per frame
  const RESEED = 0.045;       // chance a static pixel is re-seeded
  const TEX = 384;            // layer texture size, px
  const FLAKE_SIZE = 1.08;    // sprite width in spacings, for a particle of size 1
  const HOT_T = 4.5;          // temperature that reads as white-hot
  const SOFT = 0.16;          // softness of a layer's growing edge, in sprite half-sizes
  const BLUR = 1.2;           // extra softening of the weathered outline when it is drawn
  const WATER_SPAN = 4;       // spacings per unit of the water's wave pattern: the water is part of the surface, and zooms with it
  const FACETS = 4.5;         // facets across half a sprite
  const SHADOW_REACH = 0.15;  // a layer's shadow falls this far from it, spacings, for each tier it stands above the surface
  const SHADOW_SLAB = 0.72;   // the share of grains darkened under a layer's whole footprint: it is a slab, not only its strokes
  const SHADOW_CONTACT = 0.5; // and, close in all round it, the share darkened where it meets what it rests on
  const SHADOW_TOWARDS = [0.555, 0.832];   // down and to the right on screen: the light comes from the upper left
  const SHADOW_SHADE = [0.56, 0.53, 0.66]; // what a shadowed grain keeps of its colour (shadows on shadows multiply)
  const SHADOW_GRAINS = 1.5;  // how solid a shadow is: this times the blurred outline is the share of grains it darkens
  const SUNK_PITCH = 0.62;    // the unseen snowflakes that shape the ground sit about this far apart, times the scale there, spacings
  const TERRACES = 0.2;       // the ground steps down from the rock across the nearest this-much of the surface (as a share of it)
  const PITS = 0.05;          // out on the flat floor beyond, this share of spots go deeper still
  const LEVEL = 0.1;          // one level of ground, as stored in the height buffer
  const EDGE_REACH = 0.1;     // an edge is found by comparing the ground this far either side, spacings
  const EDGE_GRAINS = 0.55;   // a full step facing straight at the light (or away) colours this share of its grains
  const EDGE_LIT = [0.9, 1.0, 0.9, 0.45];     // a grain on an edge facing the light goes this far towards this colour
  const EDGE_SHADE = [0.0, 0.17, 0.03, 0.62];  // and one on an edge facing away, towards this
  const SEEP = 2.6;           // a liquid crosses the hollows of a snowflake this many times slower than it runs along the strokes
  const GEO_SPAN = 3.2;       // the longest way along a shape that the layer texture can hold, in half-widths
  const GRAIN_DEPTH = 0.7;    // a snowflake's grains, against the deepest grain of the static
  const RGB = Shapes.RGB;
  // Each ink, deepened: the colour the static's grains start from before they pale.
  const DEEP = Object.fromEntries(Object.entries(RGB).map(([name, rgb]) => {
    const grey = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    return [name, rgb.map(c => Math.max(0, Math.min(255, (grey + (c - grey) * 1.7) * 0.86)))];
  }));

  const R = {
    W: 0, H: 0, dpr: 1, unit: 0,        // unit: screen px per spacing
    stage: null, gl: null, programs: null,
    field: null, fw: 0, fh: 0, flip: 0, frame: 0, flood: true,
    camPx: [0, 0], staticPx: [0, 0],    // the screen's top-left corner on the surface, in device px: now, and when the static last stepped
    staticUnit: 0,                      // device px per spacing when the static last stepped
    visible: 0,                         // snowflakes drawn last frame
    cellsTex: null, cells: null, owner: null, ownerDist: null,
    style: 'stylised', layerTex: {}, radii: {}, thumbs: {},
    quads: new Float32Array(0), quadBuffer: null, quadVao: null,
    seen: new Float32Array(0), tiers: [],   // the particles in view, and where each tier's quads start
    // the oil: where it comes out (spacings), spacings one run of the gradient covers, seconds a run takes to pass, how far it has spread
    pour: { x: 0, y: 0, run: 1.3, every: 9, reach: 0, lut: new Uint8Array(256 * 4), tex: null },
    images: null,
  };

  function loadImages() {
    return Promise.all(Chem.LAYERS.map(name => new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve([name, im]);
      im.onerror = () => reject(new Error(`could not load layer ${name}`));
      im.src = LAYER_SRC[name];
    }))).then(pairs => { R.images = Object.fromEntries(pairs); });
  }

  // ------------------------------------------------------------------ shaders

  // Light through rippling water, as it falls on the snowflakes (the bare
  // static does not catch it). The surface is a sum of slow plane waves.
  // Light bends at it, so some patches of the floor gather light into bright
  // moving threads and others are left a little dimmer: where neighbouring
  // rays converge is where the map from surface to floor folds, and that is
  // one over the determinant of (identity + depth x the surface's curvature).
  // ripple() returns that brightness (1 = undisturbed) and the surface's slope.
  const WATER = `
    uniform float uTime, uWaterScale;
    vec3 ripple(vec2 fragCoord) {
      vec2 p = fragCoord * uWaterScale;
      vec2 slope = vec2(0.0);
      float xx = 0.0, yy = 0.0, xy = 0.0;
      const vec4 WAVES[6] = vec4[6](        // direction x, direction y, height, speed
        vec4( 1.00,  0.35, 0.30,  0.42), vec4(-0.55,  1.10, 0.26, -0.37), vec4( 0.30, -1.45, 0.17,  0.55),
        vec4( 1.90,  0.80, 0.09, -0.70), vec4(-1.50, -1.70, 0.07,  0.83), vec4( 2.60, -0.90, 0.045, 1.05));
      for (int k = 0; k < 6; k++) {
        vec2 dir = WAVES[k].xy;
        float phase = dot(dir, p) + WAVES[k].w * uTime + float(k) * 1.7;
        float c = WAVES[k].z * cos(phase), s = WAVES[k].z * sin(phase);
        slope += c * dir;
        xx -= s * dir.x * dir.x; yy -= s * dir.y * dir.y; xy -= s * dir.x * dir.y;
      }
      const float DEPTH = 1.75;
      float fold = (1.0 + DEPTH * xx) * (1.0 + DEPTH * yy) - DEPTH * DEPTH * xy * xy;
      return vec3(min(1.0 / (abs(fold) + 0.22), 4.0), slope);
    }
    // how much paler the light makes this spot, 0..1
    float glimmer(float bright) { return smoothstep(1.15, 3.6, bright); }`;

  const FULLSCREEN = `#version 300 es
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }`;

  // One step of the static. uCells holds, for every heat cell, the four layer
  // colours of the particle that owns it (rgb) and how hot it is (a).
  const STATIC_STEP = `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uPrev, uCells;
    uniform ivec2 uSize, uGrid;
    uniform float uScale;     // a pixel's place on screen a step ago is its place now (measured from the top-left,
    uniform vec2 uOffset;     // downwards) times uScale plus uOffset: the camera has floated, and perhaps zoomed
    uniform vec2 uCam;        // where the screen's top-left corner is on the surface, px
    uniform float uCellPx, uStealRadius, uSmear, uReseed, uSteal;
    uniform uint uFrame;
    out vec4 colour;
    uvec3 pcg(uvec3 v) {
      v = v * 1664525u + 1013904223u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      v ^= v >> 16u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      return v;
    }
    vec2 inDisc(uint bits, float radius) {       // a random offset inside a disc
      float a = float(bits & 0xffffu) / 65535.0 * 6.2831853;
      return sqrt(float(bits >> 16u) / 65535.0) * radius * vec2(cos(a), sin(a));
    }
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy);
      uvec3 h = pcg(uvec3(p, uFrame));
      float u = float(h.x) / 4294967296.0;
      vec2 down = vec2(gl_FragCoord.x, float(uSize.y) - gl_FragCoord.y) * uScale + uOffset;
      ivec2 was = ivec2(floor(vec2(down.x, float(uSize.y) - down.y)));   // where this bit of the surface was on screen a step ago
      bool fresh = any(lessThan(was, ivec2(0))) || any(greaterThanEqual(was, uSize));   // it has only just come into view
      if (u < uReseed || fresh) {
        vec2 q = gl_FragCoord.xy + inDisc(h.y, uSmear);   // smeared, so nothing has an edge
        ivec2 cell = ivec2(floor((uCam + vec2(q.x, float(uSize.y) - q.y)) / uCellPx));
        cell = ((cell % uGrid) + uGrid) % uGrid;          // the surface wraps round
        vec4 seed = texelFetch(uCells, ivec2(cell.x * 4 + int(h.z & 3u), cell.y), 0);
        // from the colour, through pastels, to white; heat pushes every grain lighter
        float pale = float[8](0.0, 0.0, 0.0, 0.18, 0.18, 0.42, 0.68, 0.94)[(h.z >> 2u) & 7u];
        pale += (1.0 - pale) * 0.55 * seed.a;
        colour = vec4(mix(seed.rgb, vec3(1.0), pale), 1.0);
      } else if (u < uReseed + uSteal) {
        ivec2 from = clamp(was + ivec2(round(inDisc(h.y, uStealRadius))), ivec2(0), uSize - 1);
        colour = texelFetch(uPrev, from, 0);
      } else {
        colour = texelFetch(uPrev, was, 0);
      }
    }`;

  const STATIC_SHOW = `#version 300 es
    precision highp float;
    uniform sampler2D uField;
    out vec4 colour;
    void main() { colour = texelFetch(uField, ivec2(gl_FragCoord.xy), 0); }`;

  // Snowflake layers. Each vertex carries where it is on its sprite, which
  // layer, how the sprite is turned, how far the layer's soft edge has
  // travelled, and how much it glows.
  const FLAKE_VERT = `#version 300 es
    layout(location = 0) in vec2 aPos;
    layout(location = 1) in vec2 aLocal;
    layout(location = 2) in vec2 aTurn;
    layout(location = 3) in float aLayer;
    layout(location = 4) in float aEdge;
    layout(location = 5) in float aGlow;
    layout(location = 6) in float aSeed;
    uniform vec2 uLift;               // nothing for the layer itself; for its shadow, how far that falls from it
    out vec2 vLocal, vTurn;
    out float vLayer, vEdge, vGlow, vSeed;
    void main() {
      vLocal = aLocal; vTurn = aTurn; vLayer = aLayer; vEdge = aEdge; vGlow = aGlow; vSeed = aSeed;
      gl_Position = vec4(aPos + uLift, 0.0, 1.0);
    }`;

  // A layer's shadow: the same quad, shifted, drawn before the layer and
  // multiplied into whatever is already there. It is made of grains too: a
  // share of the pixels under the layer's blurred outline are darkened, the
  // rest left alone, re-rolled every few frames like everything else.
  const SHADOW_FRAG = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2DArray;
    uniform sampler2DArray uLayers;
    uniform uint uFrame;
    uniform vec3 uShadow;             // how blurred this shadow is; how strong; and a number to roll its grains apart from the other shadow's
    in vec2 vLocal, vTurn;
    in float vLayer, vEdge, vGlow, vSeed;
    out vec4 colour;
    uvec3 pcg(uvec3 v) {
      v = v * 1664525u + 1013904223u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      v ^= v >> 16u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      return v;
    }
    void main() {
      vec3 at = vec3(vLocal * 0.5 + 0.5, vLayer);
      // the layer's strokes, and its whole footprint: it throws a shadow as a slab would
      float outline = texture(uLayers, at, uShadow.x).a;
      float slab = smoothstep(0.04, 0.16, texture(uLayers, at, uShadow.x + 0.6).a);
      float cover = max(outline * ${SHADOW_GRAINS.toFixed(2)}, slab * ${SHADOW_SLAB.toFixed(2)}) * uShadow.y
                  * (1.0 - smoothstep(vEdge - ${SOFT.toFixed(2)}, vEdge + ${SOFT.toFixed(2)}, length(vLocal)));
      uvec2 p = uvec2(gl_FragCoord.xy);
      uint beat = pcg(uvec3(p, 11u)).x & 3u;
      uvec3 h = pcg(uvec3(p, (uFrame + beat) / 4u * 8u + 5u + uint(uShadow.z)));
      if (float(h.x) / 4294967296.0 >= cover) discard;
      colour = vec4(${SHADOW_SHADE.map(c => c.toFixed(2)).join(', ')}, 1.0);
    }`;

  // A snowflake is made of the same grain as the static: every screen pixel
  // inside it is one grain of the layer's colour, re-rolled every few frames.
  // Its outline arrives already faded, texturised and dispersed (see
  // buildLayers), and is broken further into triangular facets, each denser
  // or thinner and paler or deeper than the next, so what shows is a jagged,
  // rock-like clump forming out of the static rather than a drawing. Grains are deeper than the static's so the clump reads, and
  // paler on the side facing the light.
  const FLAKE_FRAG = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2DArray;
    uniform sampler2DArray uLayers;   // rg: surface normal, b: shade, a: opacity
    uniform vec3 uDeep[5];            // each layer's grain colour before it pales
    uniform uint uFrame;
    uniform vec2 uDrift;              // how far the camera has floated, px: the water stays with the surface
    // the pour: a gradient let out of one snowflake, time after time
    uniform sampler2D uGradient;      // the gradient, left to right
    uniform vec2 uSource;             // where it comes out, in buffer px
    uniform float uUnitPx;            // buffer px per spacing
    uniform float uTier;              // how high this layer stands: 0 lies on the surface, 4 is the top of a full snowflake
    uniform vec4 uOil;                // seconds; spacings one run of the gradient covers; seconds one run takes to pass; how far the oil has spread, spacings
    ${WATER}
    in vec2 vLocal, vTurn;
    in float vLayer, vEdge, vGlow, vSeed;
    out vec4 colour;
    uvec3 pcg(uvec3 v) {
      v = v * 1664525u + 1013904223u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      v ^= v >> 16u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      return v;
    }
    // smooth noise, 0..1, one cell per unit
    float smoothNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
      ivec2 c = ivec2(i) + 4096;
      float a = float(pcg(uvec3(c, 91u)).x), b = float(pcg(uvec3(c + ivec2(1, 0), 91u)).x);
      float d = float(pcg(uvec3(c + ivec2(0, 1), 91u)).x), e = float(pcg(uvec3(c + ivec2(1, 1), 91u)).x);
      return mix(mix(a, b, u.x), mix(d, e, u.x), u.y) / 4294967296.0;
    }
    // a slow sideways push that changes from place to place and drifts with time
    vec2 fold(vec2 p, float time) {
      return vec2(smoothNoise(p + vec2(0.0, time)), smoothNoise(p + vec2(31.7, -time))) - 0.5;
    }
    void main() {
      vec3 at = vec3(vLocal * 0.5 + 0.5, vLayer);
      vec4 t = texture(uLayers, at);
      float blurred = texture(uLayers, at, ${BLUR.toFixed(1)}).a;      // the weathered outline, softened a little more
      // triangular facets, different for every snowflake
      vec2 q = vLocal * ${FACETS.toFixed(1)} + 40.0 + vSeed * 9.0;
      vec2 f = fract(q);
      uvec3 facet = pcg(uvec3(uvec2(floor(q)) * 2u + uint(step(1.0, f.x + f.y)), uint(vSeed * 4096.0)));
      float chunk = float(facet.x) / 4294967296.0, face = float(facet.y) / 4294967296.0;
      float cover = mix(blurred, t.a, 0.3) * 1.9 * mix(0.3, 1.4, chunk)
                  * (1.0 - smoothstep(vEdge - ${SOFT.toFixed(2)}, vEdge + ${SOFT.toFixed(2)}, length(vLocal)));
      // ---- the oil. EVERY snowflake is a source: oil wells out at the top
      // of each one and runs down its tiers, so each layer is covered a
      // little later than the one above it, and each keeps throwing its
      // shadow onto the film on the layer below.
      // vGlow carries two things about this snowflake: how many layers it
      // has (times eight) plus half its width in spacings.
      float layers = floor(vGlow / 8.0), girth = vGlow - 8.0 * layers;
      float mine = fract(vSeed * 7.31);                              // this snowflake's own number, 0..1
      // where this grain is from its snowflake's centre, in spacings, turned as the snowflake is
      vec2 from = girth * vec2(vLocal.x * vTurn.x - vLocal.y * vTurn.y, vLocal.x * vTurn.y + vLocal.y * vTurn.x);
      // and where it is on the rock as a whole: the swirls that fold the film
      // are shared by all of them, so neighbouring films marble together
      vec2 place = gl_FragCoord.xy / uUnitPx;
      // It spreads ALONG THE SHAPE. t.b is how far this grain is from the hub
      // by way of the strokes, in half-widths (see alongShape): the oil creeps
      // out along the arms and round the rings first, and only then seeps
      // into the hollows between them.
      float shape = t.b * ${GEO_SPAN.toFixed(1)} * girth;
      float drop = 0.3 * (layers - 1.0 - uTier);                     // tiers below its top
      vec2 swirl = 0.3 * fold(place * 0.45, uOil.x * 0.05) + 0.14 * fold(place * 1.2 + 7.0, uOil.x * 0.09);
      float away = shape + drop + swirl.x + swirl.y + 1.1 * smoothNoise(place * 0.3 + 19.0);
      // each starts in its own time, and its oil creeps out to cover it, fast at first and then slowly
      float since = max(0.0, uOil.x - 7.0 * mine);
      float reach = (girth * 2.3 + 0.3 * layers) * (1.0 - exp(-since / 5.0));
      float edge = shape + drop + 0.25 * (smoothNoise(place * 1.6 + 3.0) - 0.5);
      float on = since > 0.0 ? 1.0 - smoothstep(reach - 0.22, reach + 0.03, edge) : 0.0;
      // where it has got to it lies as a film, strokes and hollows alike, within the snowflake's own outline
      float film = smoothstep(0.03, 0.14, texture(uLayers, at, 3.0).a);
      cover = max(cover, 0.94 * on * film);
      // each pixel re-rolls every fourth frame, on its own beat, so the whole shape buzzes
      uvec2 p = uvec2(gl_FragCoord.xy);
      uint beat = pcg(uvec3(p, 7u)).x & 3u;
      uvec3 h = pcg(uvec3(p, (uFrame + beat) / 4u * 8u + uint(vLayer + 0.5)));
      if (float(h.x) / 4294967296.0 >= cover) discard;   // grains thin out towards the edge
      // the sprite is turned, so turn its normals with it: the light stays put
      vec2 slope = t.rg * 2.0 - 1.0;
      vec2 turned = vec2(slope.x * vTurn.x - slope.y * vTurn.y, slope.x * vTurn.y + slope.y * vTurn.x);
      vec3 n = normalize(vec3(turned, sqrt(max(0.05, 1.0 - dot(slope, slope)))));
      // the light comes down through the water: its direction leans with the ripple above this spot
      vec3 water = ripple(gl_FragCoord.xy + uDrift);
      vec3 light = normalize(vec3(-0.3 - 0.9 * water.y, -0.45 + 0.9 * water.z, 0.75));
      float lit = max(dot(n, light), 0.0);
      float pale = float[4](0.0, 0.0, 0.14, 0.34)[h.y & 3u];
      pale += (1.0 - pale) * clamp(0.4 * lit * lit + 0.7 * glimmer(water.x) + 0.3 * (face - 0.4), 0.0, 1.0);   // each facet catches the light its own way
      vec3 body = uDeep[int(vLayer + 0.5)];

      // the gradient, run after run across the film, creeping outwards
      // The gradient is laid end to end and then back again: one run goes from
      // its first colour to its last, the next from its last back to its first,
      // so neighbouring runs always meet at the same colour and there is no seam.
      // (Each snowflake starts at its own point in it.)
      float along = 1.0 - abs(fract((away / uOil.y - uOil.x / uOil.z + mine) * 0.5) * 2.0 - 1.0);
      vec3 poured = texture(uGradient, vec2(along, 0.5)).rgb;
      float lightness = dot(poured, vec3(0.299, 0.587, 0.114));
      body = mix(body, poured, 0.97 * on);
      pale *= 1.0 - 0.85 * on;                               // oil is smooth: far fewer pale grains, the gradient's own colours
      // its creeping edge glows a little
      pale += (1.0 - pale) * 0.4 * on * smoothstep(reach - 0.4, reach - 0.08, edge) * step(since, 14.0);
      // and its lightest parts shine like a wet surface: broad gleams where the
      // relief underneath turns to the light and where the water's light crosses
      float gleam = smoothstep(0.62, 0.95, lit) + 1.1 * glimmer(water.x);
      pale += (1.0 - pale) * clamp(on * smoothstep(0.5, 0.86, lightness) * (0.1 + 0.9 * gleam), 0.0, 1.0);
      colour = vec4(mix(body, vec3(1.0), pale), 1.0);
    }`;

  // The unseen snowflakes that shape the ground: one instance per layer,
  // placed by the GPU from where it lies on the surface, and added into the
  // height buffer (red: levels up from the floor; green: levels down).
  const GROUND_VERT = `#version 300 es
    layout(location = 0) in vec2 aCorner;       // the quad's corner, -1..1
    layout(location = 1) in vec2 iCentre;       // where it is on the surface, spacings
    layout(location = 2) in vec2 iTurn;         // cos and sin of how it is turned
    layout(location = 3) in vec3 iShape;        // half its width in spacings; which layer; +1 raises the ground, -1 lowers it
    uniform vec2 uOrigin;                       // the screen's top-left corner on the surface, spacings
    uniform vec2 uPerSpacing;                   // clip units per spacing
    out vec2 vLocal;
    out float vLayer, vWay;
    void main() {
      vLocal = aCorner; vLayer = iShape.y; vWay = iShape.z;
      vec2 at = iCentre + iShape.x * vec2(aCorner.x * iTurn.x - aCorner.y * iTurn.y, aCorner.x * iTurn.y + aCorner.y * iTurn.x) - uOrigin;
      gl_Position = vec4(at.x * uPerSpacing.x - 1.0, 1.0 - at.y * uPerSpacing.y, 0.0, 1.0);
    }`;

  const GROUND_FRAG = `#version 300 es
    precision highp float; precision highp sampler2DArray;
    uniform sampler2DArray uLayers;
    in vec2 vLocal;
    in float vLayer, vWay;
    out vec4 colour;
    void main() {
      // the outline blurred and then firmed up: a level area with a sloping edge
      float here = smoothstep(0.07, 0.34, texture(uLayers, vec3(vLocal * 0.5 + 0.5, vLayer), 1.5).a) * ${LEVEL.toFixed(2)};
      colour = vWay > 0.0 ? vec4(here, 0.0, 0.0, 1.0) : vec4(0.0, here, 0.0, 1.0);
    }`;

  // The edges of the ground, drawn over the static. Level ground is left
  // alone whatever its depth. Where the height changes, a share of the grains
  // are coloured by which way that slope faces: towards the light, pale;
  // away from it, dark.
  const EDGES_FRAG = `#version 300 es
    precision highp float; precision highp int;
    uniform sampler2D uHeight;
    uniform ivec2 uSize;
    uniform int uReach;
    uniform uint uFrame;
    out vec4 colour;
    uvec3 pcg(uvec3 v) {
      v = v * 1664525u + 1013904223u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      v ^= v >> 16u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      return v;
    }
    float level(ivec2 q) {
      vec4 t = texelFetch(uHeight, clamp(q, ivec2(0), uSize - 1), 0);
      return (t.r - t.g) / ${LEVEL.toFixed(2)};
    }
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy);
      float across = level(p + ivec2(uReach, 0)) - level(p - ivec2(uReach, 0));
      float up = level(p + ivec2(0, uReach)) - level(p - ivec2(0, uReach));
      // the light comes from the upper left; a slope faces it if the ground rises away from it
      float facing = ${SHADOW_TOWARDS[0].toFixed(3)} * across - ${SHADOW_TOWARDS[1].toFixed(3)} * up;
      uint beat = pcg(uvec3(p, 23u)).x & 7u;
      uvec3 h = pcg(uvec3(p, (uFrame + beat) / 8u * 8u + 3u));
      if (float(h.x) / 4294967296.0 >= min(abs(facing) * ${EDGE_GRAINS.toFixed(2)}, 0.85)) discard;
      colour = facing > 0.0 ? vec4(${EDGE_LIT.map(c => c.toFixed(2)).join(', ')}) : vec4(${EDGE_SHADE.map(c => c.toFixed(2)).join(', ')});
    }`;

  function program(gl, vert, frag) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const uniforms = {};
    for (let k = 0; k < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); k++) {
      const name = gl.getActiveUniform(prog, k).name.replace('[0]', '');
      uniforms[name] = gl.getUniformLocation(prog, name);
    }
    return { prog, uniforms };
  }

  // A vertex buffer of floats, laid out as the named attributes in order.
  function stream(gl, prog, layout) {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = layout.reduce((n, [, size]) => n + size, 0) * 4;
    let offset = 0;
    for (const [name, size] of layout) {
      const at = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, offset);
      offset += size * 4;
    }
    gl.bindVertexArray(null);
    return { vao, buffer };
  }

  function init(stage) {
    const gl = stage.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) throw new Error('this browser does not offer WebGL2');
    R.stage = stage; R.gl = gl;
    R.programs = {
      step: program(gl, FULLSCREEN, STATIC_STEP),
      show: program(gl, FULLSCREEN, STATIC_SHOW),
      flake: program(gl, FLAKE_VERT, FLAKE_FRAG),
      shadow: program(gl, FLAKE_VERT, SHADOW_FRAG),
      ground: program(gl, GROUND_VERT, GROUND_FRAG),
      edges: program(gl, FULLSCREEN, EDGES_FRAG),
    };
    R.blank = gl.createVertexArray();
    const q = stream(gl, R.programs.flake.prog, [['aPos', 2], ['aLocal', 2], ['aTurn', 2], ['aLayer', 1], ['aEdge', 1], ['aGlow', 1], ['aSeed', 1]]);
    R.quadVao = q.vao; R.quadBuffer = q.buffer;
    R.cellsTex = gl.createTexture();
    // the snowflakes that shape the ground: one unit quad, and a buffer with one entry per layer
    R.sunkVao = gl.createVertexArray(); R.sunkBuffer = gl.createBuffer();
    gl.bindVertexArray(R.sunkVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CORNERS), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.sunkBuffer);
    for (const [at, size, offset] of [[1, 2, 0], [2, 2, 8], [3, 3, 16]]) {
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28, offset);
      gl.vertexAttribDivisor(at, 1);
    }
    gl.bindVertexArray(null);
    buildLayers('stylised');
  }

  // ------------------------------------------------------------------- layers

  function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h), span = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[y * w + x] = acc / span;
        acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / span;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
    return out;
  }

  function hash2(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // smooth noise, 0..1, one cell per unit
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }


  // How far each point of a layer is from the snowflake's hub ALONG THE SHAPE:
  // the way a liquid let out at the middle would have to travel. It runs
  // freely along the drawn strokes (the raised part) and SEEP times slower
  // across the hollows between them, so arms and rings are reached first and
  // the gaps fill in afterwards. In half-widths of the sprite. (Worked out on
  // a grid half as fine as the drawing, by spreading out from the middle.)
  function alongShape(alpha, px) {
    const n = px >> 1, cells = n * n, solid = new Uint8Array(cells), far = new Float32Array(cells).fill(Infinity);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const j = 2 * y * px + 2 * x;
      solid[y * n + x] = (alpha[j] + alpha[j + 1] + alpha[j + px] + alpha[j + px + 1]) / 4 > 0.3 ? 1 : 0;
    }
    // a heap of (distance, cell), smallest first
    const keys = new Float32Array(cells * 9), vals = new Int32Array(cells * 9);
    let size = 0;
    const push = (key, val) => {
      let at = size++;
      while (at > 0) { const up = (at - 1) >> 1; if (keys[up] <= key) break; keys[at] = keys[up]; vals[at] = vals[up]; at = up; }
      keys[at] = key; vals[at] = val;
    };
    const pop = () => {
      const top = vals[0], key = keys[--size], val = vals[size];
      let at = 0;
      for (;;) {
        let down = 2 * at + 1;
        if (down >= size) break;
        if (down + 1 < size && keys[down + 1] < keys[down]) down++;
        if (keys[down] >= key) break;
        keys[at] = keys[down]; vals[at] = vals[down]; at = down;
      }
      keys[at] = key; vals[at] = val;
      return top;
    };
    const mid = n >> 1, step = 2 / n;
    for (const c of [mid * n + mid, mid * n + mid - 1, (mid - 1) * n + mid, (mid - 1) * n + mid - 1]) { far[c] = 0; push(0, c); }
    while (size > 0) {
      const d = keys[0], c = pop();
      if (d > far[c]) continue;
      const cx = c % n, cy = (c / n) | 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const x = cx + ox, y = cy + oy;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const to = y * n + x, cost = d + step * (ox && oy ? 1.4142 : 1) * (solid[to] ? 1 : SEEP);
        if (cost < far[to]) { far[to] = cost; push(cost, to); }
      }
    }
    return (x, y) => far[Math.min(n - 1, y >> 1) * n + Math.min(n - 1, x >> 1)];
  }

  // Turn the five drawings of a style into one texture. The drawing is not
  // used as it stands. It is weathered first:
  //   faded      — the strokes are blurred into a soft body well under full strength;
  //   texturised — that body is eaten into by clumpy and gritty noise;
  //   dispersed  — a wide halo around it is sown with loose specks, thinning outwards.
  // The clean opacity still becomes a height map, whose slope is the surface
  // normal the light plays on.
  function buildLayers(style) {
    const gl = R.gl, px = TEX, half = px / 2;
    const drawn = style === 'drawn';
    const scratch = document.createElement('canvas');
    scratch.width = scratch.height = px;
    const sg = scratch.getContext('2d', { willReadFrequently: true });
    const data = new Uint8Array(px * px * 4 * Chem.LAYERS.length);
    R.radii[style] = {}; R.thumbs[style] = {};

    Chem.LAYERS.forEach((name, layer) => {
      if (drawn) { sg.clearRect(0, 0, px, px); sg.drawImage(R.images[name], 0, 0, px, px); }
      else Shapes.draw(name, sg, px);
      const src = sg.getImageData(0, 0, px, px).data;
      const ink = RGB[name], inkLum = 0.299 * ink[0] + 0.587 * ink[1] + 0.114 * ink[2];
      const alpha = new Float32Array(px * px);
      for (let j = 0; j < px * px; j++) {
        const a = src[j * 4 + 3] / 255;
        alpha[j] = drawn ? 1 - Math.pow(1 - a, 1.25) : a;   // the brushwork is translucent; firm it up a little
      }
      const along = alongShape(alpha, px);
      const r1 = Math.max(1, Math.round(px / 150));
      const tight = boxBlur(boxBlur(alpha, px, px, r1), px, px, r1);
      const wide = boxBlur(boxBlur(alpha, px, px, r1 * 3), px, px, r1 * 3);
      const halo = boxBlur(boxBlur(alpha, px, px, r1 * 7), px, px, r1 * 7);
      const strength = px / 26, mix = drawn ? 0.35 : 0.2;
      const thumb = sg.createImageData(px, px), base = layer * px * px * 4;
      let rIn = 1, rOut = 0;
      for (let y = 0, j = 0; y < px; y++) {
        for (let x = 0; x < px; x++, j++) {
          const xl = Math.max(0, x - 1), xr = Math.min(px - 1, x + 1);
          const yu = Math.max(0, y - 1), yd = Math.min(px - 1, y + 1);
          const hx = (1 - mix) * (tight[y * px + xr] - tight[y * px + xl]) + mix * (wide[y * px + xr] - wide[y * px + xl]);
          const hy = (1 - mix) * (tight[yd * px + x] - tight[yu * px + x]) + mix * (wide[yd * px + x] - wide[yu * px + x]);
          const ax = -hx * strength, ay = -hy * strength, len = Math.hypot(ax, ay, 1);
          const nx = ax / len, ny = ay / len, nz = 1 / len, q = j * 4;
          // shade: how the brush's own colour varies around the layer's ink (flat for the formal drawings)
          const lum = 0.299 * src[q] + 0.587 * src[q + 1] + 0.114 * src[q + 2];
          const shade = drawn && src[q + 3] > 8 ? Math.min(1, Math.max(0, lum / inkLum - 0.2)) : 1;
          data[base + q] = 127.5 + 127.5 * nx; data[base + q + 1] = 127.5 + 127.5 * ny;
          const clump = vnoise(x / 30, y / 30, layer * 7 + 1), grit = vnoise(x / 8, y / 8, layer * 7 + 2);
          const body = (0.3 * tight[j] + 0.7 * wide[j]) * (0.2 + 1.5 * clump * clump) * (0.5 + 0.7 * grit);
          const speck = hash2(x, y, layer * 7 + 3) < halo[j] * (0.5 + 1.1 * grit) ? 0.5 + 0.5 * clump : 0;
          const weathered = Math.min(1, body * 1.3 + speck * Math.max(0, 1 - body * 2.5));
          // (the blue channel held the brush's shade, which the formal drawings do not use: here it carries the way along the shape)
          data[base + q + 2] = 255 * Math.min(1, along(x, y) / GEO_SPAN); data[base + q + 3] = 255 * weathered;
          if (alpha[j] > 0.16) {
            const rr = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
            if (rr < rIn) rIn = rr;
            if (rr > rOut) rOut = rr;
          }
          // a flat copy in the layer's ink, for the state map
          for (let c = 0; c < 3; c++) thumb.data[q + c] = ink[c] * (0.75 + 0.25 * shade);
          thumb.data[q + 3] = 255 * alpha[j];
        }
      }
      R.radii[style][name] = { rIn: Math.max(0, rIn - 0.1), rOut: Math.min(1, rOut + 0.12) };   // room for the halo
      const c = document.createElement('canvas');
      c.width = c.height = px;
      c.getContext('2d').putImageData(thumb, 0, 0);
      R.thumbs[style][name] = c;
    });

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, px, px, Chem.LAYERS.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    R.layerTex[style] = tex;
  }

  // 'stylised' (the formal drawings) or 'drawn' (the hand-drawn cut-outs).
  function setStyle(style) {
    if (!R.layerTex[style]) buildLayers(style);
    R.style = style;
  }

  // ---------------------------------------------------------------- geometry

  // The vessel is measured in spacings; this picks how many screen pixels one
  // spacing is, and returns how much of the vessel the screen then shows.
  // There is no grid: particles sit wherever the vessel put them.
  function layout(density) {
    const gl = R.gl;
    R.W = innerWidth; R.H = innerHeight;
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.unit = Math.max(6, Math.min(R.W, R.H) / density);
    R.fw = R.stage.width = Math.round(R.W * R.dpr);
    R.fh = R.stage.height = Math.round(R.H * R.dpr);

    // two copies of the static, one read while the other is written
    if (R.field) for (const f of R.field) { gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.fbo); }
    R.field = [0, 1].map(() => {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, R.fw, R.fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    });
    // and the height of the ground, as the screen shows it
    if (R.height) { gl.deleteTexture(R.height.tex); gl.deleteFramebuffer(R.height.fbo); }
    R.height = { tex: gl.createTexture(), fbo: gl.createFramebuffer() };
    gl.bindTexture(gl.TEXTURE_2D, R.height.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, R.fw, R.fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.height.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.height.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    R.flip = 0;
    return { width: R.W / R.unit, height: R.H / R.unit };
  }

  // Tie the static to a vessel, and start it as the one colour everything begins in.
  function bind(sim) {
    const gl = R.gl;
    R.cells = new Uint8Array(sim.gw * 4 * sim.gh * 4);
    R.owner = new Int32Array(sim.gw * sim.gh);
    R.ownerDist = new Float32Array(sim.gw * sim.gh);
    gl.bindTexture(gl.TEXTURE_2D, R.cellsTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sim.gw * 4, sim.gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    R.staticPx = R.camPx; R.staticUnit = R.unit * R.dpr;
    sink(sim);
    flood();
  }

  // Lay out the unseen snowflakes that shape the ground. Out in the open
  // there are none: that is the floor. Towards the rock there are more, with
  // more layers, each layer a level up, so the ground climbs to the rock in
  // steps shaped like their outlines. And a few spots on the floor get ones
  // that go down instead: pits.
  function sink(sim) {
    const gl = R.gl, pitch = 0.7, data = [];
    R.sunkCount = 0;
    if (!sim.terrain) return;
    let a = 12345;
    const rand = () => { a = (Math.imul(a, 1664525) + 1013904223) | 0; return (a >>> 0) / 4294967296; };
    const cols = Math.max(1, Math.round(sim.width / pitch)), rows = Math.max(1, Math.round(sim.height / pitch));
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = (col + rand()) * sim.width / cols, y = (row + rand()) * sim.height / rows;
        const scale = sim.scaleAt(x, y), fill = Math.min(1, (pitch / (SUNK_PITCH * scale)) ** 2);
        // 0 out on the floor, 1 at the rock
        const near = Math.min(1, Math.max(0, (sim.lie(x, y) - (sim.terrain.water - TERRACES)) / TERRACES));
        let layers = 0, way = 1;
        if (near > 0) { if (rand() < fill) layers = Math.min(5, Math.floor(near * 3.6 + rand())); }
        else if (rand() < PITS * fill) { way = -1; layers = 1 + ((rand() * 3) | 0); }
        if (!layers) continue;
        const turn = rand() * 6.283, gene = 0.7 + rand() * 0.6;
        const half = 1.5 * FLAKE_SIZE * gene * scale * (0.4 + 0.15 * layers) / 2;   // broad, so neighbours join into terraces
        const order = Chem.LAYERS.map((_, k) => k).sort(() => rand() - 0.5).slice(0, layers);
        for (const layer of order) data.push(x, y, Math.cos(turn), Math.sin(turn), half, layer, way);
      }
    }
    R.sunkCount = data.length / 7;
    gl.bindBuffer(gl.ARRAY_BUFFER, R.sunkBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  }

  // Re-seed every pixel on the next frame.
  function flood() { R.flood = true; }

  // The pour's gradient: stops of { position 0..1, color [r, g, b] }, blended in straight lines.
  function setGradient(stops) {
    const gl = R.gl, lut = R.pour.lut;
    stops = [...stops].sort((a, b) => a.position - b.position);
    for (let k = 0; k < 256; k++) {
      const at = k / 255;
      let a = stops[0], b = stops[stops.length - 1];
      for (let n = 0; n + 1 < stops.length; n++) if (at >= stops[n].position && at <= stops[n + 1].position) { a = stops[n]; b = stops[n + 1]; break; }
      const mix = b.position > a.position ? Math.min(1, Math.max(0, (at - a.position) / (b.position - a.position))) : 0;
      for (let ch = 0; ch < 3; ch++) lut[k * 4 + ch] = a.color[ch] + (b.color[ch] - a.color[ch]) * mix;
      lut[k * 4 + 3] = 255;
    }
    if (!R.pour.tex) R.pour.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, R.pour.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // Zoom: make one spacing this many screen pixels.
  function scale(unit) { R.unit = unit; }

  // Put the screen's top-left corner at (x, y) on the surface, in spacings.
  // It may be anywhere: the vessel wraps round. Snapped to whole pixels, so
  // the static and the snowflakes slide together.
  function look(x, y) {
    const px = R.unit * R.dpr;
    R.camPx = [Math.round(x * px), Math.round(y * px)];
  }

  // ---------------------------------------------------------------- per frame

  const ease = p => p * p * (3 - 2 * p);

  // Where the soft edge of a transition is, as a fraction of the sprite's
  // half-size. Positive: centre -> out. Negative: out -> in.
  function waveRadius(t, progress) {
    let rIn = 1, rOut = 0;
    const changing = t.from.mask ^ t.to.mask, radii = R.radii[R.style];
    Chem.LAYERS.forEach((name, bit) => {
      if (!(changing >> bit & 1)) return;
      rIn = Math.min(rIn, radii[name].rIn);
      rOut = Math.max(rOut, radii[name].rOut);
    });
    rIn -= SOFT; rOut += SOFT;   // start fully hidden, end fully shown
    const p = ease(progress);
    return t.sign > 0 ? rIn + (rOut - rIn) * p : rOut + (rIn - rOut) * p;
  }

  // Which particle (if any) each heat cell takes its colours from, and how hot
  // it is. Written into the small texture the static shader reads.
  function tune(sim) {
    const { gw, gh } = sim, cell = Sim.CELL, cells = R.cells;
    R.owner.fill(-1); R.ownerDist.fill(Infinity);
    for (let i = 0; i < sim.high; i++) {
      const t = sim.trans[i];
      if (sim.absent[i] && !t) continue;
      const coming = t && t.from === Sim.VOID, going = t && t.to === Sim.VOID;
      // its colour reaches as far as it does, growing in and shrinking out with it
      const there = coming ? ease(sim.progress[i]) : going ? 1 - ease(sim.progress[i]) : 1;
      const reach = 0.6 * sim.size[i] * there;
      const x0 = Math.floor((sim.x[i] - reach) / cell), x1 = Math.floor((sim.x[i] + reach) / cell);
      const y0 = Math.floor((sim.y[i] - reach) / cell), y1 = Math.floor((sim.y[i] + reach) / cell);
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const d = Math.hypot((gx + 0.5) * cell - sim.x[i], (gy + 0.5) * cell - sim.y[i]);
          const c = ((gy % gh) + gh) % gh * gw + ((gx % gw) + gw) % gw;      // round the edge
          if (d < reach + cell * 0.5 && d < R.ownerDist[c]) { R.ownerDist[c] = d; R.owner[c] = i; }
        }
      }
    }
    for (let c = 0; c < gw * gh; c++) {
      const i = R.owner[c];
      let layers = sim.origin.layers;                 // bare ground keeps the starting colour
      if (i >= 0) {
        const t = sim.trans[i];
        layers = t && t.to === Sim.VOID ? t.from.layers : t ? t.to.layers : Chem.STATES[sim.state[i]].layers;
      }
      const hot = 255 * Math.min(1, sim.heat[c] / (cell * cell) / Chem.HEAT_CAPACITY / HOT_T);
      // the oil, roughly, at the snowflake that owns this cell: only a trace
      // on the static between its strokes, for the oil is on the snowflakes
      let on = 0, lut = 0;
      if (i >= 0) {
        const turn = i * 0.37 - R.seconds / R.pour.every;
        on = 0.12 * Math.min(1, R.seconds / 8);
        const back = turn / 2 - Math.floor(turn / 2);           // there and back again, as in the shader
        lut = Math.min(255, Math.floor((1 - Math.abs(back * 2 - 1)) * 256)) * 4;
      }
      for (let k = 0; k < 4; k++) {
        const rgb = DEEP[layers[k % layers.length]], q = (c * 4 + k) * 4;
        for (let ch = 0; ch < 3; ch++) cells[q + ch] = rgb[ch] + (R.pour.lut[lut + ch] - rgb[ch]) * on;
        cells[q + 3] = hot;
      }
    }
  }

  // One quad per layer per particle in view, in tiers: every particle's
  // lowest layer first, then every particle's second, and so on. R.tiers
  // gets the vertex each tier starts at.
  function buildQuads(sim) {
    const LAYERS = Chem.LAYERS.length;
    const sx = 2 * R.unit / R.W, sy = 2 * R.unit / R.H;
    // the middle of the screen on the surface, and half of what the screen shows, in spacings
    const px = R.unit * R.dpr, halfW = R.W / R.unit / 2, halfH = R.H / R.unit / 2;
    const midX = R.camPx[0] / px + halfW, midY = R.camPx[1] / px + halfH;
    // which particles are in view, and where on screen
    let seen = R.seen, count = 0;
    for (let i = 0; i < sim.high; i++) {
      if (sim.absent[i] && !sim.trans[i]) continue;
      const half = FLAKE_SIZE * sim.size[i] / 2;
      // where it is from the middle of the screen, the short way round the vessel
      let dx = sim.x[i] - midX, dy = sim.y[i] - midY;
      dx -= Math.round(dx / sim.width) * sim.width; dy -= Math.round(dy / sim.height) * sim.height;
      if (Math.abs(dx) > halfW + half * 1.42 || Math.abs(dy) > halfH + half * 1.42) continue;
      if (count * 3 + 3 > seen.length) { const bigger = new Float32Array(Math.max(3072, seen.length * 2)); bigger.set(seen); seen = R.seen = bigger; }
      seen[count * 3] = i; seen[count * 3 + 1] = dx + halfW; seen[count * 3 + 2] = dy + halfH;
      count++;
    }
    R.visible = count;
    if (count * LAYERS * 60 > R.quads.length) R.quads = new Float32Array(count * LAYERS * 60 * 2);
    const v = R.quads;
    let n = 0;
    for (let tier = 0; tier < LAYERS; tier++) {
      R.tiers[tier] = n / 10;
      for (let k = 0; k < count; k++) {
        const i = seen[k * 3], t = sim.trans[i];
        const mask = t ? t.from.mask | t.to.mask : Chem.STATES[sim.state[i]].mask;
        // its layer on this tier: the tier-th one it has, counting from the bottom
        let layer = -1;
        for (let bit = 0, below = 0; bit < LAYERS; bit++) {
          if (mask >> bit & 1 && below++ === tier) { layer = bit; break; }
        }
        if (layer < 0) continue;
        const ox = seen[k * 3 + 1], oy = seen[k * 3 + 2], half = FLAKE_SIZE * sim.size[i] / 2;
        const cos = Math.cos(sim.turn[i]), sin = Math.sin(sim.turn[i]);
        let count = 0;
        for (let bit = 0; bit < LAYERS; bit++) count += mask >> bit & 1;
        const glow = 8 * count + half;                                 // the oil: how many layers this snowflake has, and half its width
        const seed = (sim.gene[i] * 53.7 + sim.turn[i] * 7.3) % 1;      // its own facets, fixed for its life
        // 9: far outside the sprite, so fully shown
        const e = t && (t.from.mask ^ t.to.mask) >> layer & 1 ? waveRadius(t, sim.progress[i]) : 9;
        for (let corner = 0; corner < 6; corner++) {
          const lx = CORNERS[corner * 2], ly = CORNERS[corner * 2 + 1];
          const qx = ox + half * (lx * cos - ly * sin), qy = oy + half * (lx * sin + ly * cos);
          v[n++] = qx * sx - 1; v[n++] = 1 - qy * sy;
          v[n++] = lx; v[n++] = ly; v[n++] = cos; v[n++] = sin;
          v[n++] = layer; v[n++] = e; v[n++] = glow; v[n++] = seed;
        }
      }
    }
    R.tiers[LAYERS] = n / 10;
    return n / 10;
  }
  const CORNERS = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];

  // Step the static, then draw it and the snowflakes.
  function draw(sim, seconds, stepping) {
    R.seconds = seconds;
    const gl = R.gl, P = R.programs;
    gl.viewport(0, 0, R.fw, R.fh);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(R.blank);

    // (the static must follow the camera even while everything else is paused)
    const moved = R.camPx[0] !== R.staticPx[0] || R.camPx[1] !== R.staticPx[1] || R.unit * R.dpr !== R.staticUnit;
    if (stepping || R.flood || moved) {
      tune(sim);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.cellsTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sim.gw * 4, sim.gh, gl.RGBA, gl.UNSIGNED_BYTE, R.cells);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.field[R.flip].tex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.field[1 - R.flip].fbo);
      const u = P.step.uniforms;
      gl.useProgram(P.step.prog);
      gl.uniform1i(u.uPrev, 0); gl.uniform1i(u.uCells, 1);
      gl.uniform2i(u.uSize, R.fw, R.fh); gl.uniform2i(u.uGrid, sim.gw, sim.gh);
      const cellPx = Sim.CELL * R.unit * R.dpr, wrap = (v, size) => v - Math.floor(v / size) * size;
      const was = R.staticUnit / (R.unit * R.dpr);     // 1 unless the zoom changed
      gl.uniform1f(u.uScale, was);
      gl.uniform2f(u.uOffset, R.camPx[0] * was - R.staticPx[0], R.camPx[1] * was - R.staticPx[1]);
      gl.uniform2f(u.uCam, wrap(R.camPx[0], sim.gw * cellPx), wrap(R.camPx[1], sim.gh * cellPx));
      R.staticPx = R.camPx; R.staticUnit = R.unit * R.dpr;
      gl.uniform1f(u.uCellPx, cellPx);
      gl.uniform1f(u.uStealRadius, Math.max(3, 0.16 * R.unit * R.dpr));
      gl.uniform1f(u.uSmear, 0.2 * R.unit * R.dpr);
      gl.uniform1f(u.uReseed, R.flood ? 1 : RESEED); gl.uniform1f(u.uSteal, STEAL);
      gl.uniform1ui(u.uFrame, R.frame++);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      R.flip = 1 - R.flip; R.flood = false;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.field[R.flip].tex);
    gl.useProgram(P.show.prog);
    gl.uniform1i(P.show.uniforms.uField, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);

    // the ground: its height into a buffer, then its edges over the static.
    // The vessel wraps round, so near a seam the ground is drawn again a
    // vessel's width or height away.
    if (R.sunkCount) {
      const u = P.ground.uniforms, px = R.unit * R.dpr, wrap = (v, size) => v - Math.floor(v / size) * size;
      const left = wrap(R.camPx[0] / px, sim.width), top = wrap(R.camPx[1] / px, sim.height), edge = 4;
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.height.fbo);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(P.ground.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.layerTex[R.style]);
      gl.uniform1i(u.uLayers, 0);
      gl.uniform2f(u.uPerSpacing, 2 * R.unit / R.W, 2 * R.unit / R.H);
      gl.blendFunc(gl.ONE, gl.ONE);                  // levels add up
      gl.bindVertexArray(R.sunkVao);
      // a copy with its corner at (ox, oy) from the screen's shows on screen only if it reaches into it
      for (const oy of [-top - sim.height, -top, -top + sim.height]) {
        if (oy > R.H / R.unit + edge || oy + sim.height < -edge) continue;
        for (const ox of [-left - sim.width, -left, -left + sim.width]) {
          if (ox > R.W / R.unit + edge || ox + sim.width < -edge) continue;
          gl.uniform2f(u.uOrigin, -ox, -oy);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, R.sunkCount);
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const ue = P.edges.uniforms;
      gl.useProgram(P.edges.prog);
      gl.bindVertexArray(R.blank);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.height.tex);
      gl.uniform1i(ue.uHeight, 0);
      gl.uniform2i(ue.uSize, R.fw, R.fh);
      gl.uniform1i(ue.uReach, Math.max(1, Math.round(EDGE_REACH * px)));
      gl.uniform1ui(ue.uFrame, R.frame);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    const verts = buildQuads(sim);
    if (verts) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.layerTex[R.style]);
      const u = P.flake.uniforms, us = P.shadow.uniforms;
      gl.useProgram(P.flake.prog);
      gl.uniform1i(u.uLayers, 0);
      gl.uniform2f(u.uLift, 0, 0);
      gl.uniform1f(u.uTime, seconds); gl.uniform1f(u.uWaterScale, 1 / (WATER_SPAN * R.unit * R.dpr));
      gl.uniform2f(u.uDrift, R.camPx[0], -R.camPx[1]);
      gl.uniform3fv(u.uDeep, Chem.LAYERS.flatMap(name => DEEP[name].map(c => c / 255 * GRAIN_DEPTH)));
      gl.uniform1ui(u.uFrame, R.frame);
      // the oil
      const px = R.unit * R.dpr;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.pour.tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uGradient, 2);
      gl.uniform2f(u.uSource, R.pour.x * px - R.camPx[0], R.fh - (R.pour.y * px - R.camPx[1]));
      gl.uniform1f(u.uUnitPx, px);
      gl.uniform4f(u.uOil, seconds, R.pour.run, R.pour.every, R.pour.reach);
      gl.useProgram(P.shadow.prog);
      gl.uniform1i(us.uLayers, 0);
      gl.uniform1ui(us.uFrame, R.frame);
      gl.bindVertexArray(R.quadVao); gl.bindBuffer(gl.ARRAY_BUFFER, R.quadBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, R.quads.subarray(0, verts * 10), gl.DYNAMIC_DRAW);
      // tier by tier: its shadows, multiplied into everything below, then the tier itself
      for (let tier = 0; tier < Chem.LAYERS.length; tier++) {
        const first = R.tiers[tier], n = R.tiers[tier + 1] - first;
        if (!n) continue;
        const reach = SHADOW_REACH * (tier + 1) * R.unit;        // screen px
        gl.useProgram(P.shadow.prog);
        gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
        // two shadows for each tier. One close in all round it, soft, where it
        // rests on what is below; one thrown down and to the right, further
        // the higher the tier stands.
        gl.uniform2f(us.uLift, 2 * 0.2 * reach * SHADOW_TOWARDS[0] / R.W, -2 * 0.2 * reach * SHADOW_TOWARDS[1] / R.H);
        gl.uniform3f(us.uShadow, 3.4, SHADOW_CONTACT, 40);
        gl.drawArrays(gl.TRIANGLES, first, n);
        gl.uniform2f(us.uLift, 2 * reach * SHADOW_TOWARDS[0] / R.W, -2 * reach * SHADOW_TOWARDS[1] / R.H);
        gl.uniform3f(us.uShadow, 2.4, 1, 0);
        gl.drawArrays(gl.TRIANGLES, first, n);
        gl.useProgram(P.flake.prog);
        gl.uniform1f(u.uTier, tier);
        gl.blendFunc(gl.ONE, gl.ZERO);
        gl.drawArrays(gl.TRIANGLES, first, n);
      }
    }
    gl.bindVertexArray(null);
  }

  // screen px -> vessel coordinates, in spacings (not wrapped: the vessel's own functions do that)
  function toVessel(x, y) { return [R.camPx[0] / (R.unit * R.dpr) + x / R.unit, R.camPx[1] / (R.unit * R.dpr) + y / R.unit]; }

  // ------------------------------------------------------------ the state map

  // Tiers run left to right (top to bottom on a tall screen).
  const MAP_SPOTS = {
    burst: [0, 0], lattice: [0, 0.25], corona: [0, 0.5], web: [0, 0.75], star: [0, 1],
    green: [1, 0.125], purple: [1, 0.875],
    meadow: [2, 0.14], orchid: [2, 0.5], dusk: [2, 0.86],
    full: [3, 0.5],
  };
  // how far along its line each label sits (the corona lines cross the others)
  const MAP_LABEL_AT = { 'corona>meadow': 0.2, 'corona>dusk': 0.2, 'green>orchid': 0.62, 'purple>orchid': 0.62 };
  // on a tall screen the lines run close together, so stagger every label
  const MAP_LABEL_AT_TALL = {
    'burst>green': 0.34, 'lattice>green': 0.62, 'web>purple': 0.34, 'star>purple': 0.62,
    'corona>meadow': 0.2, 'corona>dusk': 0.36, 'green>meadow': 0.3, 'green>orchid': 0.56,
    'purple>orchid': 0.56, 'purple>dusk': 0.3, 'meadow>full': 0.26, 'orchid>full': 0.5, 'dusk>full': 0.74,
  };

  function drawMap(canvas, sim) {
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(3,3,6,0.9)';
    g.fillRect(0, 0, W, H);

    const tall = H > W * 1.15;
    const font = Math.max(10, Math.min(13, Math.min(W, H) / 62));
    const labelH = font * (tall ? 4.5 : 3.2);  // name + energy under each node
    const padTop = tall ? 112 : 84, padBottom = tall ? 70 : 118, padSide = Math.max(40, W * 0.07);
    const long = tall ? H - padTop - padBottom : W - 2 * padSide;
    const cross = tall ? W - 2 * padSide : H - padTop - padBottom;
    // five nodes share the first tier, so they set the size
    const node = Math.max(36, Math.min(120, tall ? Math.min(cross / 5 - 10, long / 4 - labelH - 60) : Math.min(cross / 5 - labelH - 6, long / 6.5)));
    const mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    const spot = id => {
      const [tier, across] = MAP_SPOTS[id];
      if (tall) return [padSide + node / 2 + (cross - node) * across, padTop + node / 2 + (long - node - labelH) * tier / 3];
      return [padSide + node / 2 + (long - node) * tier / 3, padTop + node / 2 + (cross - node - labelH) * across];
    };
    const counts = Sim.census(sim);

    g.textBaseline = 'middle';
    for (const e of Chem.EDGES) {
      const [x0, y0] = spot(e.low.id), [x1, y1] = spot(e.high.id);
      g.strokeStyle = 'rgba(200,200,215,0.28)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    for (const e of Chem.EDGES) {
      const [x0, y0] = spot(e.low.id), [x1, y1] = spot(e.high.id);
      const at = (tall ? MAP_LABEL_AT_TALL : MAP_LABEL_AT)[`${e.low.id}>${e.high.id}`] || 0.5;
      let lx = x0 + (x1 - x0) * at, ly = y0 + (y1 - y0) * at;
      if (tall) {   // keep clear of the text under the upper node
        const top = y0 + node / 2 + labelH + font, bottom = y1 - node / 2 - font;
        ly = top + (bottom - top) * at;
        lx = x0 + (x1 - x0) * (ly - y0) / (y1 - y0);
      }
      const label = `${e.Ea.toFixed(1)} / ${e.stored.toFixed(1)}`;
      g.font = `${font}px ${mono}`; g.textAlign = 'center';
      const tw = g.measureText(label).width + 10;
      g.fillStyle = 'rgba(3,3,6,0.92)';
      g.fillRect(lx - tw / 2, ly - font * 0.8, tw, font * 1.6);
      g.fillStyle = '#b9b8c6';
      g.fillText(label, lx, ly);
    }
    for (const s of Chem.STATES) {
      const [x, y] = spot(s.id);
      g.fillStyle = 'rgba(3,3,6,1)';
      g.beginPath(); g.arc(x, y, node * 0.5, 0, 2 * Math.PI); g.fill();
      for (const name of s.layers) g.drawImage(R.thumbs[R.style][name], x - node / 2, y - node / 2, node, node);
      g.font = `${font}px ${mono}`; g.textAlign = 'center';
      g.fillStyle = '#ecebf4';
      g.fillText(s.name, x, y + node / 2 + font * 0.9);
      g.fillStyle = '#8d8c9b';
      if (tall) {
        g.fillText(`E ${s.E.toFixed(1)}`, x, y + node / 2 + font * 2.2);
        g.fillText(`${counts[s.id]} now`, x, y + node / 2 + font * 3.5);
      } else g.fillText(`E ${s.E.toFixed(1)}  ·  ${counts[s.id]} now`, x, y + node / 2 + font * 2.2);
    }

    g.textAlign = 'left';
    g.fillStyle = '#ecebf4'; g.font = `600 ${font + 3}px ${mono}`;
    g.fillText('State map', padSide, 30);
    g.fillStyle = '#8d8c9b'; g.font = `${font}px ${mono}`;
    let y = wrapText(g, 'E is the energy a state stores, in q. Line labels read: activation energy / energy the step stores.', padSide, 30 + font * 1.9, W - 2 * padSide - 190, font * 1.45);
    y = H - padBottom + 26;
    y = wrapText(g, 'Growing runs ' + (tall ? 'down' : 'right') + ': over the first number, and it takes the second out of the heat around it. Shedding runs back over the same first number, returns ' + Math.round(Chem.EFFICIENCY * 100) + '% of the second as heat, and the shed layers land nearby as a new snowflake.', padSide, y, W - 2 * padSide, font * 1.45);
    if (!tall) wrapText(g, 'Series:  ' + Chem.SERIES.map(s => s.path.map(id => Chem.byId[id].name).join(' › ')).join('   ·   '), padSide, y + font * 0.5, W - 2 * padSide, font * 1.45);
  }

  // Draws wrapped text and returns the y of the line after it.
  function wrapText(g, text, x, y, maxWidth, lineHeight) {
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (g.measureText(next).width > maxWidth && line) { g.fillText(line, x, y); y += lineHeight; line = word; }
      else line = next;
    }
    if (line) { g.fillText(line, x, y); y += lineHeight; }
    return y;
  }

  return { loadImages, init, layout, bind, flood, scale, look, setGradient, draw, drawMap, setStyle, toVessel, R };
})();
