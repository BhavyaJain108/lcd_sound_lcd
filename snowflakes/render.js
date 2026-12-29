'use strict';
// Drawing, in WebGL2. The core of it lives here:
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
//      surface, its next stands one tier up, and so on, and all of one tier
//      is drawn before any of the next.
//   3. the STATE MAP — every state, the energy it stores, every transition.
//   4. the KIT and the CTX that features draw with (see world.js and README.md,
//      "Adding a feature"). Everything else in the picture — the relief of the
//      ground, the shadows, whatever comes next — is a feature in features/.
//
// A frame: the static steps and is shown; then the features draw, stage by
// stage: 'ground', 'flakes' (the snowflakes are a feature there), 'over'.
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
  const STEADY_GLOW = 0.19;   // how much a crystallised snowflake with stored heat glows (the average of what its pulse used to flash)
  const FLAKE_SIZE = 1.08;    // sprite width in spacings, for a particle of size 1
  const HOT_T = 4.5;          // temperature that reads as white-hot
  const SOFT = 0.16;          // softness of a layer's growing edge, in sprite half-sizes
  // How grainy everything is, 0..1. At 1 a thing either colours a pixel or it does not, by the pixel's own random
  // number, and each grain picks its own shade. At 0 everything is smooth: a thing shows by its share, in one shade.
  const GRAININESS = 0.22;
  const GRAINY = `
    float grainy(float share, float rnd) {
      return clamp((share - mix(0.5, rnd, ${GRAININESS.toFixed(3)})) / ${(1 - 0.98 * GRAININESS).toFixed(4)} + 0.5, 0.0, 1.0);
    }`;
  const BLUR = 0.45;          // extra softening of the weathered outline when it is drawn
  const WATER_SPAN = 4;       // spacings per unit of the water's wave pattern: the water is part of the surface, and zooms with it
  const FACETS = 4.5;         // facets across half a sprite
  const LIGHT = [0.555, 0.832];   // which way shadows fall on screen (x right, y down): the light comes from the upper left
  const LEVEL = 0.1;          // one level of ground, as stored in the height buffer
  const COPY_MARGIN = 4;      // a wrapped copy of the vessel is drawn if it comes within this many spacings of the screen
  const GRAIN_DEPTH = 0.7;    // a snowflake's grains, against the deepest grain of the static
  // Blooms: a coral bursting into a gradient (see "blooms" below, and features/blooms.js)
  // A dark, grey floor is drawn as metal. dark: how dark it must be (its brightest channel, 0..1: fully metal below
  // the first, not at all above the second); grey: how grey (the spread of its channels, likewise); pale: what is
  // left of its grains' usual paling; sheen: the part of the slow noise that is the sheen; shine: how pale a grain goes in it;
  // stain: how bright a bloom's stain is on it (a dark tint of its colours, so the floor stays dark).
  const FLOOR = { dark: [0.16, 0.3], grey: [0.05, 0.12], pale: 0.16, sheen: [0.6, 0.9], shine: 0.6, stain: 0.4 };
  // How much a layer stands out by height (0..1): for each tier it is above the surface, and for each level of ground
  // under it; then how much more solid that makes it, and how much less of it pales.
  const STAND = { tier: 0.2, ground: 0.12, solid: 0.45, full: 0.45 };
  const TILE = 48;            // the screen is cut into tiles this many px across, each with a list of the blooms that can reach it
  const SLOTS = 16;           // ...of up to this many (a multiple of four)
  const RUNS = 8;             // on the ground a bloom's colour runs on up to this far past its reach, down into the deep, spacings
  const BLOOMS = 96;          // the most at once, counting those still dissolving
  const SEEP = 2.6;           // a liquid crosses the hollows of a snowflake this many times slower than it runs along the strokes
  const GEO_SPAN = 3.2;       // the longest way along a shape that the texture can hold, in half-widths
  const POUR = { every: 2.8, speed: 1.8, band: 0.8 };   // a pour: seconds between waves, spacings a second, the share of the gap a wave fills
  const OIL = { run: 1.3, every: 9 };                   // oil: spacings one run of the gradient covers, seconds a run takes to pass
  // a beam: how wide one ring of snowflakes is (spacings); rings a second the colours step outwards;
  // how many solid colours it takes from its scheme; how far behind each lower layer of a snowflake runs (steps)
  const BEAM = { ring: 1.7, rate: 1.5, colours: 5, lag: 0.5 };
  // A bloom also stains the sea round it, more faintly, in far broader bands with wavering, blurred edges:
  // how far past the coral's own reach (times, plus spacings); spacings one run of the gradient covers;
  // seconds a run takes to pass; how far a grain of sea goes towards the gradient's colour; how much of that colour is greyed
  // level, pools, peaks: how much of a stain shows on ground at the floor's own level, how much more for each level below
  // it (the colour pools in the deep), and the little that is left over the peaks.
  const SEA = { reach: [2.8, 10], run: 12, every: 26, strength: 0.5, greyed: 0.2, level: 0.4, pools: 0.14, peaks: 0.05 };
  // The colours come from the Palette (palette.js) and can change while the
  // page runs. DEEP: each layer's colour, and the water's, as the static's
  // grains start out before they pale. RGB: a lighter ink of each, for the
  // map and for features that want one. Both are refilled in place by
  // recolour(), so anything holding on to them sees the change.
  const RGB = {}, DEEP = {};

  const R = {
    W: 0, H: 0, dpr: 1, unit: 0,        // unit: screen px per spacing
    sharp: 1,                           // how much of the screen's own resolution is drawn (see sharpen)
    stage: null, gl: null, programs: null,
    field: null, fw: 0, fh: 0, flip: 0, frame: 0, flood: true,
    camPx: [0, 0], staticPx: [0, 0],    // the screen's top-left corner on the surface, in device px: now, and when the static last stepped
    staticUnit: 0,                      // device px per spacing when the static last stepped
    visible: 0,                         // snowflakes drawn last frame
    cellsTex: null, cells: null, owner: null, ownerDist: null,
    style: 'stylised', layerTex: {}, alongTex: {}, radii: {}, thumbs: {},
    gradTex: null, gradRows: {},        // the gradients blooms use, one to a row, and each one's row by name
    quads: new Float32Array(0), quadBuffer: null, quadVao: null,
    seen: new Float32Array(0), tiers: [],   // the particles in view, and where each tier's quads start
    height: null,                           // the height of the ground as the screen shows it: { tex, fbo }
    copies: new Float32Array(18), ncopies: 0,   // the wrapped copies of the vessel on screen this frame: the origin to draw each from
    images: null,
  };

  // The hand-drawn cut-outs (layers.js, two thirds of a megabyte) are only
  // fetched when the drawn style is first asked for.
  function loadImages() {
    if (R.images) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'layers.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('could not load the drawn layers'));
      document.head.appendChild(script);
    }).then(() => Promise.all(Chem.LAYERS.map(name => new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve([name, im]);
      im.onerror = () => reject(new Error(`could not load layer ${name}`));
      im.src = LAYER_SRC[name];
    })))).then(pairs => { R.images = Object.fromEntries(pairs); });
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
    uniform sampler2D uGround;        // the height of the ground on screen (as it was drawn last frame)
    uniform float uScale;     // a pixel's place on screen a step ago is its place now (measured from the top-left,
    uniform vec2 uOffset;     // downwards) times uScale plus uOffset: the camera has floated, and perhaps zoomed
    uniform vec2 uCam;        // where the screen's top-left corner is on the surface, px
    uniform float uCellPx, uStealRadius, uSmear, uReseed, uSteal;
    uniform vec3 uFloor;      // the bare floor's colour
    uniform uint uFrame;
    // blooms stain the sea round them (see SEA)
    uniform sampler2D uGradients;
    uniform float uTime, uUnitPx;
    uniform vec2 uDrift;              // how far the camera has floated, px
    uniform int uBlooms;
    uniform vec4 uBloomAt[${BLOOMS}], uBloomIs[${BLOOMS}];
    out vec4 colour;
    uvec3 pcg(uvec3 v) {
      v = v * 1664525u + 1013904223u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      v ^= v >> 16u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      return v;
    }
    // smooth noise, 0..1, one cell per unit: a look into a small texture of random values (see init)
    uniform sampler2D uNoise;
    float smoothNoise(vec2 p) { return textureLod(uNoise, p / 128.0, 0.0).r; }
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
        // (less grain: towards the four layers' colours mixed, and not one of them picked)
        seed = mix(0.25 * (texelFetch(uCells, ivec2(cell.x * 4, cell.y), 0) + texelFetch(uCells, ivec2(cell.x * 4 + 1, cell.y), 0)
                         + texelFetch(uCells, ivec2(cell.x * 4 + 2, cell.y), 0) + texelFetch(uCells, ivec2(cell.x * 4 + 3, cell.y), 0)), seed, ${GRAININESS.toFixed(3)});
        // A dark, grey floor is metal: where this grain is bare floor, far
        // fewer of its grains go pale (so it stays dark), and a slow sheen
        // moves over it, broad bands in which the grains catch the light.
        float metal = 0.0;
        if (distance(seed.rgb, uFloor) < 0.012) {
          float most = max(uFloor.r, max(uFloor.g, uFloor.b)), least = min(uFloor.r, min(uFloor.g, uFloor.b));
          metal = (1.0 - smoothstep(${FLOOR.dark[0].toFixed(2)}, ${FLOOR.dark[1].toFixed(2)}, most)) * (1.0 - smoothstep(${FLOOR.grey[0].toFixed(2)}, ${FLOOR.grey[1].toFixed(2)}, most - least));
        }
        // A bloom stains the sea round it: the same gradient, fainter, in
        // bands several times as broad, whose edges waver widely and slowly;
        // and since the static only takes a new colour a few grains at a
        // time, those edges are blurred as well.
        if (uBlooms > 0) {
          vec2 spot = (q + uDrift) / uUnitPx;
          float weight = 0.0, clear = 1.0;        // stains that overlap blend, as on the snowflakes
          // the distance from each source is pushed about by broad swells and smaller ones (the same for all of them)
          float waver = 11.0 * (smoothNoise(spot * 0.1 + vec2(0.0, uTime * 0.015)) - 0.5) + 4.5 * (smoothNoise(spot * 0.27 - vec2(uTime * 0.02, 0.0)) - 0.5);
          vec3 stain = vec3(0.0);
          // the colour runs down into the sea: it pools where the floor is deep and hardly shows over the peaks
          vec4 ground = texture(uGround, q / vec2(uSize));
          float pools = clamp(${SEA.level.toFixed(2)} - ${SEA.pools.toFixed(2)} * (ground.r - ground.g) / ${LEVEL.toFixed(2)}, ${SEA.peaks.toFixed(2)}, 1.7);
          for (int k = 0; k < ${BLOOMS}; k++) {
            if (k >= uBlooms) break;
            vec4 B = uBloomAt[k], I = uBloomIs[k];
            float reach = I.x * ${SEA.reach[0].toFixed(2)} + ${SEA.reach[1].toFixed(1)}, away = length(q - B.xy) / uUnitPx;
            if (away > reach * 1.3) continue;
            float age = uTime - B.z;
            // the distance from the source, pushed about by broad swells and smaller ones
            float wavy = max(away + waver, 0.0);
            // When its time on the coral is up the colour runs off into the
            // water: the stain deepens for a while, goes on creeping outwards,
            // and only then dissolves, slowly.
            float gone = clamp((age - I.z) / max(I.w, 0.01), 0.0, 1.0);
            reach *= 1.0 + 0.4 * gone;
            float seeped = reach * (1.0 - exp(-age / 8.0));
            float here = (1.0 - smoothstep(seeped - 5.0, seeped, wavy)) * (1.0 - smoothstep(0.3, 1.0, wavy / reach))
                       * (0.7 + 0.65 * smoothstep(-0.1, 0.35, (age - I.z) / max(I.w, 0.01))) * (1.0 - smoothstep(0.4, 1.0, gone)) * pools;
            if (here > 0.003) {
              float at = 1.0 - abs(fract((wavy / ${SEA.run.toFixed(1)} - age / ${SEA.every.toFixed(1)}) * 0.5) * 2.0 - 1.0);
              // (a beam's stain is in solid bands that step outwards, as on the coral, but broader and slower)
              if (B.w > 1.5) at = (mod(floor(age * ${(BEAM.rate * 0.5).toFixed(2)} - wavy / ${(BEAM.ring * 2.5).toFixed(2)}), ${BEAM.colours.toFixed(1)}) + 0.5) / ${BEAM.colours.toFixed(1)};
              stain += here * textureLod(uGradients, vec2(at, I.y), 0.0).rgb;
              weight += here; clear *= 1.0 - min(1.0, ${SEA.strength.toFixed(2)} * here);
            }
          }
          if (weight > 0.0) {
            stain /= weight;
            stain = mix(stain, vec3(dot(stain, vec3(0.299, 0.587, 0.114))), ${SEA.greyed.toFixed(2)});
            seed.rgb = mix(seed.rgb, stain * mix(1.0, ${FLOOR.stain.toFixed(2)}, metal), min(0.85, 1.0 - clear));
          }
        }
        // from the colour, through pastels, to white; heat pushes every grain lighter
        float pale = mix(0.28, float[8](0.0, 0.0, 0.0, 0.18, 0.18, 0.42, 0.68, 0.94)[(h.z >> 2u) & 7u], ${GRAININESS.toFixed(3)});
        pale += (1.0 - pale) * 0.55 * seed.a;
        if (metal > 0.0) {
          vec2 at = (q + uDrift) / uUnitPx;
          float sheen = 0.6 * smoothNoise(at * 0.07 + vec2(uTime * 0.012, 0.0)) + 0.4 * smoothNoise(at * 0.23 - vec2(0.0, uTime * 0.02));
          sheen = smoothstep(${FLOOR.sheen[0].toFixed(2)}, ${FLOOR.sheen[1].toFixed(2)}, sheen);
          // (in the sheen each grain catches the light by its own amount, a few of them brightly)
          float catches = mix(0.58, float((h.z >> 8u) & 255u) / 255.0, ${GRAININESS.toFixed(3)});
          pale = mix(pale, pale * ${FLOOR.pale.toFixed(2)} + sheen * ${FLOOR.shine.toFixed(2)} * catches * catches, metal);
        }
        colour = vec4(mix(seed.rgb, vec3(1.0), pale), 1.0);
      } else if (u < uReseed + uSteal) {
        colour = texelFetch(uPrev, clamp(was + ivec2(round(inDisc(h.y, uStealRadius))), ivec2(0), uSize - 1), 0);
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
    uniform float uWater;             // 1 with the light through the water, 0 without it
    // blooms: corals bursting into a gradient
    uniform sampler2DArray uAlong;    // how far each point of a layer is from its hub by way of the strokes (see alongShape)
    uniform sampler2D uGradients;     // the gradients, one to a row
    uniform float uUnitPx;            // buffer px per spacing
    uniform float uTier;              // how high this layer stands: 0 lies on the surface
    uniform sampler2D uGround;        // the height of the ground on screen
    uniform vec2 uScreen;             // the buffer's size, px
    uniform sampler2D uTiles;         // for each tile of the screen, which blooms can reach it, oil first (see blooms.pack)
    uniform vec4 uBloomAt[${BLOOMS}];        // where each comes out (buffer px); when it began (seconds); its kind: 0 a pour, 1 oil
    uniform vec4 uBloomIs[${BLOOMS}];        // how far it reaches (spacings); its gradient's row; how long it lasts (seconds)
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
    // smooth noise, 0..1, one cell per unit: a look into a small texture of random values (see init)
    uniform sampler2D uNoise;
    float smoothNoise(vec2 p) { return textureLod(uNoise, p / 128.0, 0.0).r; }
    ${GRAINY}
    // a slow sideways push that changes from place to place and drifts with time
    vec2 fold(vec2 p, float time) { return textureLod(uNoise, (p + vec2(0.0, time)) / 128.0, 0.0).rg - 0.5; }
    void main() {
      // Most of a sprite is empty, so find that out as cheaply as possible:
      // first by where the layer's growing edge is, then by one look at the outline.
      float edge = 1.0 - smoothstep(vEdge - ${SOFT.toFixed(2)}, vEdge + ${SOFT.toFixed(2)}, length(vLocal));
      if (edge <= 0.0) discard;
      vec3 at = vec3(vLocal * 0.5 + 0.5, vLayer);
      float blurred = texture(uLayers, at, ${(BLUR * 0.7).toFixed(2)}).a;      // the weathered outline, softened a little more
      if (blurred <= 0.004) discard;
      // two of the things each vertex carries hold two numbers apiece:
      // its own seed (the fraction) with half its width in twentieths of a spacing (the whole part);
      // and how much it glows (the fraction, times 0.99) with twice how many layers it has
      float seed = fract(vSeed), girth = floor(vSeed) / 20.0;
      float tiers = floor(vGlow / 2.0), glow = (vGlow - 2.0 * tiers) / 0.99;
      // triangular facets, different for every snowflake
      vec2 q = vLocal * ${FACETS.toFixed(1)} + 40.0 + seed * 9.0;
      vec2 f = fract(q);
      uvec3 facet = pcg(uvec3(uvec2(floor(q)) * 2u + uint(step(1.0, f.x + f.y)), uint(seed * 4096.0)));
      float chunk = float(facet.x) / 4294967296.0, face = float(facet.y) / 4294967296.0;
      float cover = blurred * 1.9 * mix(0.3, 1.4, chunk) * edge;
      // A layer stands out the more, the higher it is: by its tier in its
      // snowflake, and by the ground the snowflake stands on (a peak). Up
      // there it is more solid, and more of its grains keep their full colour.
      vec4 ground = texture(uGround, gl_FragCoord.xy / uScreen);
      float stands = clamp(${STAND.tier.toFixed(2)} * uTier + ${STAND.ground.toFixed(2)} * max((ground.r - ground.g) / ${LEVEL.toFixed(2)}, 0.0), 0.0, 1.0);
      cover *= 1.0 + ${STAND.solid.toFixed(2)} * stands;
      // ---- blooms. A coral bursts into a gradient in one of two ways. Both
      // treat it as a liquid on snowflakes that have height and shape: it
      // travels ALONG each snowflake's strokes before it seeps into the
      // hollows, it comes out at the top of a snowflake and runs down its
      // layers, and layers standing above it stay dry and shadow it.
      // (each pixel re-rolls every fourth frame, on its own beat, so the whole shape buzzes)
      uvec2 p = uvec2(gl_FragCoord.xy);
      uint beat = (((p.x * 73856093u) ^ (p.y * 19349663u)) >> 13u) & 3u;
      uvec3 h = pcg(uvec3(p, (uFrame + beat) / 4u * 8u + uint(vLayer + 0.5)));
      // Each bloom gives this grain a MASK (how much of it is here) and a
      // colour. Where blooms overlap their masks are laid over each other and
      // their colours blend in proportion; none wins outright.
      float on = 0.0, rim = 0.0, oily = 0.0, weight = 0.0, clear = 1.0;
      vec3 poured = vec3(0.0);
      // Which blooms can reach this spot. And a grain that is not there cannot
      // be coloured: only oil can add one, so unless oil can reach here, stop now.
      ivec2 tile = ivec2(gl_FragCoord.xy) / ${TILE};
      vec4 slots = texelFetch(uTiles, ivec2(tile.x * ${SLOTS / 4}, tile.y), 0);
      int first = int(slots.x * 255.0 + 0.5) - 1;
      float rnd = float(h.x) / 4294967296.0;
      if (grainy(cover, rnd) <= 0.003 && (first < 0 || abs(uBloomAt[first].w - 1.0) > 0.5)) discard;
      if (first >= 0) {
        // where this snowflake's hub is on screen, and how far this grain is from it by way of the shape
        vec2 hubAt = gl_FragCoord.xy - girth * uUnitPx * vec2(vLocal.x * vTurn.x - vLocal.y * vTurn.y, -(vLocal.x * vTurn.y + vLocal.y * vTurn.x));
        float shape = texture(uAlong, at).r * ${GEO_SPAN.toFixed(1)} * girth;
        vec2 spot = (gl_FragCoord.xy + uDrift) / uUnitPx;               // this grain's place on the surface, spacings
        // what oil needs to know about this place (the same for every oil bloom, so worked out once, and only if there is oil here):
        // how ragged its edge is, where it clumps, and how its bands are folded by slow swirls
        float oilEdge = 0.0, oilClump = 0.0, oilFold = 0.0;
        if (abs(uBloomAt[first].w - 1.0) < 0.5) {
          oilEdge = 0.9 * (smoothNoise(spot * 0.6 + 3.0) - 0.5) + 0.3 * (smoothNoise(spot * 1.9 + 11.0) - 0.5);
          oilClump = 0.6 * smoothNoise(spot * 1.1 + 40.0) + 0.4 * smoothNoise(spot * 3.1 + 71.0);
          vec2 swirl = 0.3 * fold(spot * 0.45, uTime * 0.05) + 0.14 * fold(spot * 1.2 + 7.0, uTime * 0.09);
          oilFold = swirl.x + swirl.y + 1.1 * smoothNoise(spot * 0.3 + 19.0);
        }
        for (int s = 0; s < ${SLOTS}; s++) {
          if (s > 0 && (s & 3) == 0) slots = texelFetch(uTiles, ivec2(tile.x * ${SLOTS / 4} + s / 4, tile.y), 0);
          int k = int(slots[s & 3] * 255.0 + 0.5) - 1;
          if (k < 0) break;
          vec4 B = uBloomAt[k], I = uBloomIs[k];
          float hub = length(hubAt - B.xy) / uUnitPx;                   // this snowflake's distance from the source
          if (hub > I.x + girth) continue;
          float age = uTime - B.z, here = 0.0, where = 0.0, edging = 0.0;
          vec3 tint = vec3(-1.0);                                        // set by a kind that works its colour out itself
          if (B.w > 1.5) {
            // A BEAM. Colours beam out of the source one ring of snowflakes at
            // a time. A snowflake is all one ring, and each of its layers one
            // solid colour of the scheme: the top layer takes each new colour
            // first and the layers under it follow, and the same colour then
            // steps on out to the next ring (with no flash as it arrives).
            // When its time is up the source goes dark and the
            // darkness steps outwards the same way.
            float ring = floor(hub / ${BEAM.ring.toFixed(2)} + 0.5);
            float behind = ring + ${BEAM.lag.toFixed(2)} * (tiers - 1.0 - uTier);
            float phase = age * ${BEAM.rate.toFixed(2)} - behind, over = (age - I.z) * ${BEAM.rate.toFixed(2)} - behind;
            if (phase > 0.0) {
              float n = floor(phase), f = phase - n;
              vec3 was = textureLod(uGradients, vec2((mod(n - 1.0, ${BEAM.colours.toFixed(1)}) + 0.5) / ${BEAM.colours.toFixed(1)}, I.y), 0.0).rgb;
              vec3 now = textureLod(uGradients, vec2((mod(n, ${BEAM.colours.toFixed(1)}) + 0.5) / ${BEAM.colours.toFixed(1)}, I.y), 0.0).rgb;
              tint = mix(was, now, smoothstep(0.0, 0.85, f));           // (one colour runs into the next: no switch)
              here = smoothstep(0.0, 0.4, phase) * (1.0 - smoothstep(0.0, 0.8, over));
            }
          } else if (B.w < 0.5) {
            // A POUR, out of the one snowflake at the source, wave after wave.
            // Each wave reaches a snowflake a little sooner on the side that
            // faces the source, then has the way along its shape to go. Its
            // crest is deep enough to wash over tall snowflakes; behind the
            // crest it drains to a skin on the lowest layers. Every other
            // wave carries the gradient the other way round.
            bool source = hub < 0.05;
            float facing = length(gl_FragCoord.xy - B.xy) / uUnitPx - hub;
            float away = max(0.0, hub - 0.6 * girth) + 0.35 * facing + 0.9 * shape + 0.1 * (face - 0.5)
                       + (source ? 0.38 * (tiers - 1.0 - uTier) : 0.0);
            float turn = age / ${POUR.every.toFixed(2)} - away / ${(POUR.speed * POUR.every).toFixed(2)};
            float along = fract(turn) / ${POUR.band.toFixed(2)};
            float depth = source ? 9.0 : max(1.6, 3.2 - 0.15 * hub) + 3.6 * (1.0 - smoothstep(0.2, 0.9, along)) + 0.8 * (chunk - 0.5);
            float wet = 1.0 - smoothstep(depth - 0.2, depth + 0.2, uTier);
            here = turn > 0.0 && along < 1.0 ? wet * smoothstep(0.0, 0.05, along) * (1.0 - smoothstep(0.78, 1.0, along)) : 0.0;
            // When its time is up no more waves leave the source. Those already
            // out run on to the limit of its reach and off into the water,
            // each a little thinner than the last.
            float left = floor(turn) * ${POUR.every.toFixed(2)};             // when this wave left the source
            here *= left > I.z ? 0.0 : 1.0 - 0.45 * smoothstep(I.z - 3.0 * ${POUR.every.toFixed(2)}, I.z, left);
            where = mod(floor(turn), 2.0) < 0.5 ? along : 1.0 - along;
            edging = 1.0 - smoothstep(0.0, 0.14, along);
          } else {
            // OIL. It wells out of the snowflake at the source and creeps over
            // its neighbours as the pour does, from one to the next: reaching
            // each a little sooner on the side that faces the source, then
            // going the way along its shape. But it is thick: it creeps fast
            // at first and ever more slowly, lies as a film, and carries the
            // gradient there and back in bands that fold with slow swirls.
            bool source = hub < 0.05;
            float facing = length(gl_FragCoord.xy - B.xy) / uUnitPx - hub;
            float away = max(0.0, hub - 0.6 * girth) + 0.35 * facing + 0.9 * shape
                       + (source ? 0.38 * (tiers - 1.0 - uTier) : 0.0);
            float crept = I.x * 1.15 * (1.0 - exp(-age / 7.0));
            float brink = away + oilEdge;
            // it lies only so deep: deep by the source, a skin further out; layers above it stay dry
            float depth = source ? 9.0 : max(1.6, 3.6 - 0.18 * hub) + 0.7 * (chunk - 0.5);
            // When its time is up it runs off: it drains down off the higher
            // layers, and clears from the source outwards as it slides to the
            // edge and into the water, thinning as it goes.
            float drain = clamp((age - I.z) / max(0.6 * I.w, 0.01), 0.0, 1.0);
            depth -= 2.6 * drain * (source ? 3.0 : 1.0);
            float cleared = (I.x * 1.25 + 2.0) * drain * drain - 1.5;
            here = (1.0 - smoothstep(depth - 0.2, depth + 0.2, uTier)) * (1.0 - smoothstep(crept - 0.5, crept + 0.05, brink))
                 * smoothstep(cleared - 1.0, cleared + 2.5, brink) * (1.0 - 0.5 * drain);
            // and it thins with distance from the source, unevenly: further
            // out, whole patches of it are missing, more of them the further
            // you go, and what is there is sparser
            float thin = 1.0 - smoothstep(0.45, 1.0, hub / I.x);
            here *= smoothstep(oilClump - 0.14, oilClump + 0.14, thin * 1.25) * mix(0.3, 1.0, thin);
            float run = (away + oilFold) / ${OIL.run.toFixed(2)} - age / ${OIL.every.toFixed(2)};
            where = 1.0 - abs(fract(run * 0.5) * 2.0 - 1.0);
            edging = smoothstep(crept - 1.0, crept - 0.2, brink) * step(age, 16.0);
          }
          // it thins out at the limit of its reach, and fades at the end of its time
          here *= (1.0 - smoothstep(I.x - 1.5, I.x, hub)) * (1.0 - smoothstep(I.z + 0.75 * I.w, I.z + I.w + 0.01, age));
          if (here > 0.003) {
            if (tint.x < 0.0) tint = textureLod(uGradients, vec2(clamp(where, 0.0, 1.0), I.y), 0.0).rgb;
            poured += here * tint;
            rim += here * edging; oily += here * (B.w > 0.5 && B.w < 1.5 ? 1.0 : 0.0);
            weight += here; clear *= 1.0 - here;
          }
        }
        if (weight > 0.0) { poured /= weight; rim /= weight; oily /= weight; on = 1.0 - clear; }
        // Oil lies as a film over the whole snowflake, strokes and hollows
        // alike; and how much of it there is here is the share of grains that
        // are oil at all, so where it is thin it is a scatter of oil grains
        // with the snowflake showing between them, not a faint wash.
        // (as far as what is here is oil, that is; a pour stays a wash)
        if (oily > 0.0) {
          float grainIsOil = mix(on, step(float(h.z & 255u) / 255.0, on), ${GRAININESS.toFixed(3)});
          cover = max(cover, 0.94 * oily * grainIsOil * smoothstep(0.03, 0.14, texture(uLayers, at, 3.0).a));
          on = mix(on, grainIsOil, oily);
        }
      }
      float shows = grainy(cover, rnd);                  // it thins out towards the edge
      if (shows <= 0.003) discard;
      // the sprite is turned, so turn its normals with it: the light stays put
      vec4 t = texture(uLayers, at);                     // (only now, for the grains that are there: its relief and shade)
      vec2 slope = t.rg * 2.0 - 1.0;
      vec2 turned = vec2(slope.x * vTurn.x - slope.y * vTurn.y, slope.x * vTurn.y + slope.y * vTurn.x);
      vec3 n = normalize(vec3(turned, sqrt(max(0.05, 1.0 - dot(slope, slope)))));
      // the light comes down through the water: its direction leans with the ripple above this spot
      vec3 water = mix(vec3(1.0, 0.0, 0.0), ripple(gl_FragCoord.xy + uDrift), uWater);   // without it: undisturbed, straight down
      vec3 light = normalize(vec3(-0.3 - 0.9 * water.y, -0.45 + 0.9 * water.z, 0.75));
      float lit = max(dot(n, light), 0.0);
      float pale = mix(0.12, float[4](0.0, 0.0, 0.14, 0.34)[h.y & 3u], ${GRAININESS.toFixed(3)});
      pale += (1.0 - pale) * clamp(0.4 * lit * lit + 0.7 * glimmer(water.x) + 0.6 * glow + 0.3 * (face - 0.4), 0.0, 1.0);   // each facet catches the light its own way
      pale *= 1.0 - ${STAND.full.toFixed(2)} * stands;
      vec3 body = uDeep[int(vLayer + 0.5)] * (0.75 + 0.25 * t.b);
      if (on > 0.0) {
        // a bloom's colour, its glowing edge, and the shine on the lightest parts of its gradient:
        // twinkling grains for a pour, broad wet gleams for oil
        float lightness = dot(poured, vec3(0.299, 0.587, 0.114));
        body = mix(body, poured, 0.96 * on);
        pale *= 1.0 - mix(0.75, 0.85, oily) * on;
        pale += (1.0 - pale) * mix(0.55, 0.4, oily) * on * rim;
        float twinkle = step(0.9, float(h.z >> 8u) / 16777216.0);
        float gleam = mix(0.18 + 1.5 * lit * lit + 1.2 * glimmer(water.x) + 0.7 * twinkle,
                          0.1 + 0.9 * (smoothstep(0.62, 0.95, lit) + 1.1 * glimmer(water.x)), oily);
        pale += (1.0 - pale) * clamp(on * smoothstep(0.5, 0.86, lightness) * gleam, 0.0, 1.0);
      }
      colour = vec4(mix(body, vec3(1.0), pale), shows);
    }`;

  // ---------------------------------------------------- shared with features

  // Pieces of GLSL for a feature's shaders.
  const GLSL = {
    // first line of any shader
    HEAD: '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DArray;',
    // uvec3 pcg(uvec3): three well-mixed 32-bit numbers from three
    PCG: `
    uvec3 pcg(uvec3 v) {
      v = v * 1664525u + 1013904223u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      v ^= v >> 16u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      return v;
    }`,
    // float grain(uint salt, uint every): 0..1, one value per screen pixel,
    // re-rolled every `every` frames (a power of two), each pixel on its own
    // beat. Needs PCG before it, and declares `uniform uint uFrame`.
    GRAIN: `
    uniform uint uFrame;
    float grain(uint salt, uint every) {
      uvec2 p = uvec2(gl_FragCoord.xy);
      uint beat = pcg(uvec3(p, salt + 101u)).x & (every - 1u);
      return float(pcg(uvec3(p, (uFrame + beat) / every * 64u + salt)).x) / 4294967296.0;
    }`,
    // float grainy(float share, float rnd): how much of a thing that covers `share` of the pixels here shows in this
    // one, whose own random number is rnd: all or nothing when GRAININESS is 1, the share itself when it is 0.
    GRAINY,
    // what a fragment shader for kit.quads() receives
    QUAD_IN: `
    in vec2 vLocal;     // where on the quad, -1..1 each way
    in vec2 vTurn;      // cos and sin of how the quad is turned
    in float vKind;     // the instance's own number (yours to use)
    in vec4 vData;      // the instance's own four numbers (yours to use)`,
  };

  // Quads placed on the surface, one per instance, by the GPU: an instance is
  // ten floats — where its centre is (x, y, in spacings), how it is turned
  // (cos, sin), half its width in spacings, one number and then four more
  // that are the feature's own.
  const QUAD_FLOATS = 10;
  const QUAD_VERT = `#version 300 es
    layout(location = 0) in vec2 aCorner;       // the quad's corner, -1..1
    layout(location = 1) in vec2 iCentre;
    layout(location = 2) in vec2 iTurn;
    layout(location = 3) in vec2 iSize;         // half its width; its own number
    layout(location = 4) in vec4 iData;
    uniform vec2 uOrigin;                       // the screen's top-left corner on the surface, spacings
    uniform vec2 uPerSpacing;                   // clip units per spacing
    uniform vec2 uSlide;                        // (for shapes that slide as they live: how far, spacings, in one round; else nothing)
    uniform float uTime;
    out vec2 vLocal, vTurn;
    out float vKind;
    out vec4 vData;
    void main() {
      vLocal = aCorner; vTurn = iTurn; vKind = iSize.y; vData = iData;
      vec2 at = iCentre + iSize.x * vec2(aCorner.x * iTurn.x - aCorner.y * iTurn.y, aCorner.x * iTurn.y + aCorner.y * iTurn.x) - uOrigin;
      // a sliding shape: iData.z is the seconds one round takes, iData.y where in it it starts, |iData.x| how much of the slide it makes
      if (uSlide != vec2(0.0)) at += uSlide * abs(iData.x) * (fract(uTime / iData.z + iData.y) - 0.5);
      gl_Position = vec4(at.x * uPerSpacing.x - 1.0, 1.0 - at.y * uPerSpacing.y, 0.0, 1.0);
    }`;

  // The fragment shader kit.grains() draws with: grains of one colour in a
  // simple shape. vKind: 0 a soft disc, 1 a ring, 2 and up the outline of
  // snowflake layer (vKind - 2). vData: red, green, blue, and the share of
  // the shape's pixels that become grains.
  const GRAINS_FRAG = () => `${GLSL.HEAD}
    uniform sampler2DArray uLayers;
    ${GLSL.QUAD_IN}
    out vec4 colour;
    ${GLSL.PCG}
    ${GLSL.GRAIN}
    void main() {
      float r = length(vLocal), shape;
      if (vKind < 0.5) shape = 1.0 - smoothstep(0.35, 1.0, r);
      else if (vKind < 1.5) shape = 1.0 - smoothstep(0.0, 0.2, abs(r - 0.8));
      else shape = min(1.0, texture(uLayers, vec3(vLocal * 0.5 + 0.5, vKind - 2.0), ${BLUR.toFixed(1)}).a * 1.9);
      if (grain(17u, 4u) >= shape * vData.a) discard;
      colour = vec4(vData.rgb, 1.0);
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

  // A set of quads on the surface, drawn with the fragment shader `frag`
  // (which should declare GLSL.QUAD_IN). `dynamic`: it will be refilled often.
  //   set.fill(data, count)  — data: QUAD_FLOATS floats per quad (an array, or a Float32Array of which the first count quads are used)
  //   set.use()              — make its program current and return its uniform locations, to set your own before drawing
  //   set.draw(ctx)          — draw every quad, in every wrapped copy of the vessel that is on screen
  // draw() fills these uniforms itself if the shader declares them: uFrame
  // (uint), uLayers (sampler2DArray: the snowflake layers), uUnitPx (float:
  // device px per spacing), uLight (vec2: ctx.light), uTime (float: seconds).
  // It does not choose the blending: call kit.blend() first.
  function quads(frag, dynamic = false) {
    // (frag may be another set: then this one shares its program)
    const gl = R.gl, p = typeof frag === 'string' ? program(gl, QUAD_VERT, frag) : frag.program, u = p.uniforms;
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.cornerBuffer);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [at, size, offset] of [[1, 2, 0], [2, 2, 8], [3, 2, 16], [4, 4, 24]]) {
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, QUAD_FLOATS * 4, offset);
      gl.vertexAttribDivisor(at, 1);
    }
    gl.bindVertexArray(null);
    return {
      count: 0, prog: p.prog, uniforms: u, program: p,
      fill(data, count = data.length / QUAD_FLOATS) {
        const floats = data instanceof Float32Array ? data.subarray(0, count * QUAD_FLOATS) : new Float32Array(data);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, floats, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
        this.count = count;
      },
      use() { gl.useProgram(p.prog); return u; },
      // (box: where on the surface everything in the set lies, [left, top, right, bottom] in spacings; then only the
      // wrapped copies of the vessel in which that is on screen are drawn)
      draw(c, box = null) {
        if (!this.count) return;
        gl.useProgram(p.prog);
        gl.uniform2f(u.uPerSpacing, 2 * c.unit / c.W, 2 * c.unit / c.H);
        if (u.uFrame) gl.uniform1ui(u.uFrame, c.frame);
        if (u.uUnitPx) gl.uniform1f(u.uUnitPx, c.unitPx);
        if (u.uLight) gl.uniform2f(u.uLight, c.light[0], c.light[1]);
        if (u.uTime) gl.uniform1f(u.uTime, c.seconds);
        if (u.uLayers) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.layers); gl.uniform1i(u.uLayers, 0); }
        gl.bindVertexArray(vao);
        for (let k = 0; k < R.ncopies; k++) {
          const ox = R.copies[k * 2], oy = R.copies[k * 2 + 1];
          if (box && (box[2] < ox || box[0] > ox + c.view[0] || box[3] < oy || box[1] > oy + c.view[1])) continue;
          gl.uniform2f(u.uOrigin, ox, oy);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.count);
        }
      },
    };
  }

  // Grains of colour in simple shapes, placed on the surface afresh each
  // frame: clear(), add() each one, then draw(ctx).
  //   add(x, y, half, kind, r, g, b, share, turn = 0)
  //     x, y   where its centre is, spacings        half   half its width, spacings
  //     kind   0 a soft disc, 1 a ring, 2 + n the outline of snowflake layer n
  //     r g b  its colour, 0..1 each                share  the share of the shape's pixels that become grains, 0..1
  function grains() {
    const set = quads(GRAINS_FRAG(), true);
    let data = new Float32Array(QUAD_FLOATS * 64), n = 0;
    return {
      clear() { n = 0; },
      add(x, y, half, kind, r, g, b, share, turn = 0) {
        if ((n + 1) * QUAD_FLOATS > data.length) { const bigger = new Float32Array(data.length * 2); bigger.set(data); data = bigger; }
        const q = n++ * QUAD_FLOATS;
        data[q] = x; data[q + 1] = y; data[q + 2] = Math.cos(turn); data[q + 3] = Math.sin(turn);
        data[q + 4] = half; data[q + 5] = kind; data[q + 6] = r; data[q + 7] = g; data[q + 8] = b; data[q + 9] = share;
      },
      draw(c) { if (n) { set.fill(data, n); set.draw(c); } },
    };
  }

  // How what is drawn next combines with what is already there.
  function blend(how) {
    const gl = R.gl;
    if (how === 'replace') gl.blendFunc(gl.ONE, gl.ZERO);                          // grains that cover what is under them
    else if (how === 'multiply') gl.blendFunc(gl.ZERO, gl.SRC_COLOR);              // darken: what is there, times what is drawn
    else if (how === 'add') gl.blendFunc(gl.ONE, gl.ONE);                          // sum: for the height buffer
    else if (how === 'mix') gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);    // towards the colour drawn, by its alpha
    else throw new Error(`no blend called ${how}`);
  }

  // Draw one triangle that covers the screen (for a program made with kit.FULLSCREEN).
  function fullscreen() {
    R.gl.bindVertexArray(R.blank);
    R.gl.drawArrays(R.gl.TRIANGLES, 0, 3);
  }

  // Blooms: corals bursting into a gradient. A feature starts one; the
  // snowflakes' shader draws it. Each is { x, y (spacings), kind: 'beam', 'pour' or
  // 'oil', reach (spacings), gradient (a name), start (ctx.seconds), lasts (seconds on the coral),
  // dissolves (seconds more, running off into the water and dissolving there) }.
  const blooms = {
    list: [], at: new Float32Array(BLOOMS * 4), is: new Float32Array(BLOOMS * 4), MOST: BLOOMS, going: 0, TILE, SLOTS, RUNS,
    get tiles() { return this.tileTex || (this.tileTex = R.gl.createTexture()); },      // the list for each tile of the screen (see tile())
    get tex() { if (!R.gradTex) this.gradients([]); return R.gradTex; },      // the gradients, one to a row
    add(bloom) { if (this.list.length >= BLOOMS) this.list.shift(); this.list.push(bloom); },
    clear() { this.list.length = 0; this.going = 0; },
    // Set the gradients blooms may use: a list of { name, stops: [{ position 0..1, color [r, g, b] }] }.
    gradients(list) {
      const gl = R.gl, rows = Math.max(1, list.length), data = new Uint8Array(256 * rows * 4);
      R.gradRows = {};
      list.forEach((g, row) => {
        const stops = [...g.stops].sort((a, b) => a.position - b.position);
        R.gradRows[g.name] = (row + 0.5) / rows;
        for (let k = 0; k < 256; k++) {
          const at = k / 255;
          let a = stops[0], b = stops[stops.length - 1];
          for (let n = 0; n + 1 < stops.length; n++) if (at >= stops[n].position && at <= stops[n + 1].position) { a = stops[n]; b = stops[n + 1]; break; }
          const mix = b.position > a.position ? Math.min(1, Math.max(0, (at - a.position) / (b.position - a.position))) : 0;
          for (let ch = 0; ch < 3; ch++) data[(row * 256 + k) * 4 + ch] = a.color[ch] + (b.color[ch] - a.color[ch]) * mix;
          data[(row * 256 + k) * 4 + 3] = 255;
        }
      });
      if (!R.gradTex) R.gradTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, R.gradTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);     // never blend one gradient into the next
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    // Fill the shader's lists from those still going, dropping the ones that are over. Returns how many.
    pack(c) {
      const sim = c.sim, px = R.unit * R.dpr, halfW = R.W / R.unit / 2, halfH = R.H / R.unit / 2;
      const midX = R.camPx[0] / px + halfW, midY = R.camPx[1] / px + halfH;
      let n = 0;
      for (let k = 0; k < this.list.length; k++) {
        const b = this.list[k];
        if (c.seconds - b.start > b.lasts + (b.dissolves || 0) || !(b.gradient in R.gradRows)) continue;
        this.list[n] = b;
        // where its source is on screen, the short way round the vessel
        let dx = b.x - midX, dy = b.y - midY;
        dx -= Math.round(dx / sim.width) * sim.width; dy -= Math.round(dy / sim.height) * sim.height;
        this.at[n * 4] = (dx + halfW) * px; this.at[n * 4 + 1] = R.fh - (dy + halfH) * px;
        this.at[n * 4 + 2] = b.start; this.at[n * 4 + 3] = b.kind === 'oil' ? 1 : b.kind === 'beam' ? 2 : 0;
        this.is[n * 4] = b.reach; this.is[n * 4 + 1] = R.gradRows[b.gradient]; this.is[n * 4 + 2] = b.lasts; this.is[n * 4 + 3] = b.dissolves || 0;
        n++;
      }
      this.list.length = n; this.going = n;
      this.tile(c, n);
      return n;
    },
    // For each tile of the screen, list the blooms that can reach it (their
    // number plus one; 0 ends the list): oil first, then those still on the
    // coral, then those running off. The shaders look only at these.
    tile(c, n) {
      const gl = R.gl, px = R.unit * R.dpr, tw = Math.ceil(R.fw / TILE), th = Math.ceil(R.fh / TILE), across = SLOTS / 4;
      if (this.tw !== tw || this.th !== th) {
        this.tw = tw; this.th = th;
        this.lists = new Uint8Array(tw * across * th * 4); this.filled = new Uint8Array(tw * th);
        gl.bindTexture(gl.TEXTURE_2D, this.tiles);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw * across, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      }
      const lists = this.lists, filled = this.filled;
      lists.fill(0); filled.fill(0);
      for (let pass = 0; pass < 3; pass++) {
        for (let k = 0; k < n; k++) {
          const oil = this.at[k * 4 + 3] === 1, onCoral = c.seconds - this.at[k * 4 + 2] < this.is[k * 4 + 2];
          if ((oil ? 0 : onCoral ? 1 : 2) !== pass) continue;
          const cx = this.at[k * 4], cy = this.at[k * 4 + 1], r = (this.is[k * 4] + 3.5 + RUNS) * px;       // as far as it colours anything on the rock or the ground
          const x0 = Math.max(0, Math.floor((cx - r) / TILE)), x1 = Math.min(tw - 1, Math.floor((cx + r) / TILE));
          const y0 = Math.max(0, Math.floor((cy - r) / TILE)), y1 = Math.min(th - 1, Math.floor((cy + r) / TILE));
          for (let ty = y0; ty <= y1; ty++) {
            const dy = Math.max(ty * TILE - cy, 0, cy - (ty + 1) * TILE);
            for (let tx = x0; tx <= x1; tx++) {
              const dx = Math.max(tx * TILE - cx, 0, cx - (tx + 1) * TILE), t = ty * tw + tx, at = filled[t];
              if (dx * dx + dy * dy > r * r || at >= SLOTS) continue;
              lists[((ty * tw + tx) * across + (at >> 2)) * 4 + (at & 3)] = k + 1;
              filled[t] = at + 1;
            }
          }
        }
      }
      gl.bindTexture(gl.TEXTURE_2D, this.tiles);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, tw * across, th, gl.RGBA, gl.UNSIGNED_BYTE, lists);
    },
  };

  // What features draw with. (ctx.kit)
  const kit = {
    GLSL, FULLSCREEN, FLAKE_VERT, QUAD_FLOATS, LEVEL, FLAKE_SIZE, SOFT, BLUR, RGB, DEEP,
    program: (vert, frag) => program(R.gl, vert, frag),
    quads, grains, blend, fullscreen, blooms, GRAININESS,
    get radii() { return Chem.LAYERS.map(name => R.radii[R.style][name].rOut); },      // how far out each layer's drawing reaches on its sprite (its quad covers that much)
    get noise() { return R.noiseTex; },     // a 128 x 128 texture of random values, four to a texel
  };

  // What features are handed: the state of the picture this frame. One
  // object, kept up to date; see README.md, "Adding a feature".
  const ctx = {
    gl: null, kit, sim: null,
    W: 0, H: 0, dpr: 1, fw: 0, fh: 0,     // the screen in CSS px; device px per CSS px; the drawing buffer in device px
    unit: 0, unitPx: 0,                   // CSS px per spacing; device px per spacing
    zoom: 1, seconds: 0, frame: 0, paused: false,
    origin: [0, 0],                       // the screen's top-left corner on the surface, spacings (whole pixels; not wrapped)
    view: [0, 0],                         // how many spacings the screen shows, across and down
    camera: null,                         // main.js's camera: { x, y, heading, course, drift(dx, dy) }
    light: LIGHT,
    layers: null,                         // the snowflake layers: a texture array, one layer each (rg normal, b shade, a opacity)
    height: null,                         // the height of the ground on screen: { tex, fbo }
    tier: { index: 0, first: 0, count: 0 },   // during a tier() hook: which tier, and its vertices in the snowflakes' vertex array
    // surface -> screen (CSS px), by the copy of the vessel nearest the middle of the screen
    toScreen(x, y, out = [0, 0]) {
      const s = this.sim, halfW = this.view[0] / 2, halfH = this.view[1] / 2;
      let dx = x - this.origin[0] - halfW, dy = y - this.origin[1] - halfH;
      dx -= Math.round(dx / s.width) * s.width; dy -= Math.round(dy / s.height) * s.height;
      out[0] = (dx + halfW) * this.unit; out[1] = (dy + halfH) * this.unit;
      return out;
    },
    // screen (CSS px) -> surface, wrapped into the vessel
    toWorld(x, y, out = [0, 0]) {
      const s = this.sim, wx = this.origin[0] + x / this.unit, wy = this.origin[1] + y / this.unit;
      out[0] = wx - Math.floor(wx / s.width) * s.width; out[1] = wy - Math.floor(wy / s.height) * s.height;
      return out;
    },
    // fn(originX, originY) for each wrapped copy of the vessel on screen: a
    // point (x, y) of that copy is at ((x - originX) * unit, (y - originY) * unit) in CSS px
    eachCopy(fn) { for (let k = 0; k < R.ncopies; k++) fn(R.copies[k * 2], R.copies[k * 2 + 1]); },
  };

  function init(stage) {
    const gl = stage.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) throw new Error('this browser does not offer WebGL2');
    R.stage = stage; R.gl = gl; ctx.gl = gl;
    R.programs = {
      step: program(gl, FULLSCREEN, STATIC_STEP),
      show: program(gl, FULLSCREEN, STATIC_SHOW),
      flake: program(gl, FLAKE_VERT, FLAKE_FRAG),
    };
    R.blank = gl.createVertexArray();
    const q = stream(gl, R.programs.flake.prog, [['aPos', 2], ['aLocal', 2], ['aTurn', 2], ['aLayer', 1], ['aEdge', 1], ['aGlow', 1], ['aSeed', 1]]);
    R.quadVao = q.vao; R.quadBuffer = q.buffer;
    R.cellsTex = gl.createTexture();
    // a small texture of random values, for smooth noise in the shaders
    const noise = new Uint8Array(128 * 128 * 4);
    for (let k = 0, a = 9781; k < noise.length; k++) { a = (Math.imul(a, 1664525) + 1013904223) | 0; noise[k] = a >>> 24; }
    R.noiseTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, R.noiseTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    R.cornerBuffer = gl.createBuffer();          // one unit quad, shared by every set of quads
    gl.bindBuffer(gl.ARRAY_BUFFER, R.cornerBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CORNERS), gl.STATIC_DRAW);
    buildLayers('stylised');
    ctx.layers = R.layerTex[R.style];
    World.init(ctx);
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
    const ways = new Uint8Array(px * px * Chem.LAYERS.length);      // the way along each shape, for blooms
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
          data[base + q + 2] = 255 * shade; data[base + q + 3] = 255 * weathered;
          ways[layer * px * px + j] = 255 * Math.min(1, along(x, y) / GEO_SPAN);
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
    const way = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, way);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8, px, px, Chem.LAYERS.length, 0, gl.RED, gl.UNSIGNED_BYTE, ways);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    R.alongTex[style] = way;
  }

  // 'stylised' (the formal drawings) or 'drawn' (the hand-drawn cut-outs).
  function setStyle(style) {
    if (!R.layerTex[style]) buildLayers(style);
    R.style = style; ctx.layers = R.layerTex[style];
  }

  // ---------------------------------------------------------------- geometry

  // The vessel is measured in spacings; this picks how many screen pixels one
  // spacing is, and returns how much of the vessel the screen then shows.
  // There is no grid: particles sit wherever the vessel put them.
  function layout(density) {
    const gl = R.gl;
    R.W = innerWidth; R.H = innerHeight;
    R.dpr = Math.min(2, window.devicePixelRatio || 1) * R.sharp;      // buffer px per CSS px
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
    // (at a third of the screen's resolution: the ground is soft, and this is a ninth of the work)
    R.height.w = Math.ceil(R.fw / 3); R.height.h = Math.ceil(R.fh / 3);
    // (in half floats where the machine can draw into them: smooth slopes without steps, and no limit to how deep it goes)
    const fine = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    gl.texImage2D(gl.TEXTURE_2D, 0, fine ? gl.RGBA16F : gl.RGBA8, R.height.w, R.height.h, 0, gl.RGBA, fine ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.height.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.height.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    R.flip = 0;
    ctx.W = R.W; ctx.H = R.H; ctx.dpr = R.dpr; ctx.fw = R.fw; ctx.fh = R.fh; ctx.height = R.height;
    scale(R.unit);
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
    ctx.sim = sim;
    flood();
  }

  // Draw at this share of the screen's own resolution (1: every screen pixel
  // its own grain; less: fewer, larger grains, and far less work), keeping
  // the vessel and the zoom. `density` and `unit` as for layout() and scale().
  function sharpen(sharp, density, unit) {
    R.sharp = sharp;
    layout(density);
    scale(unit);
    R.staticPx = R.camPx; R.staticUnit = R.unit * R.dpr;
    flood();
  }

  // Re-seed every pixel on the next frame.
  function flood() { R.flood = true; }

  // Zoom: make one spacing this many screen pixels.
  function scale(unit) { R.unit = unit; ctx.unit = unit; ctx.unitPx = unit * R.dpr; ctx.view[0] = R.W / unit; ctx.view[1] = R.H / unit; }

  // Put the screen's top-left corner at (x, y) on the surface, in spacings.
  // It may be anywhere: the vessel wraps round. Snapped to whole pixels, so
  // the static and the snowflakes slide together.
  function look(x, y) {
    const px = R.unit * R.dpr;
    R.camPx = [Math.round(x * px), Math.round(y * px)];
    ctx.origin[0] = R.camPx[0] / px; ctx.origin[1] = R.camPx[1] / px;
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
      let layers = null;                              // bare ground is the water's colour
      if (i >= 0) {
        const t = sim.trans[i];
        layers = t && t.to === Sim.VOID ? t.from.layers : t ? t.to.layers : Chem.STATES[sim.state[i]].layers;
      }
      const hot = 255 * Math.min(1, sim.heat[c] / (cell * cell) / Chem.HEAT_CAPACITY / HOT_T);
      for (let k = 0; k < 4; k++) {
        const rgb = layers ? DEEP[layers[k % layers.length]] : DEEP.water, q = (c * 4 + k) * 4;
        cells[q] = rgb[0]; cells[q + 1] = rgb[1]; cells[q + 2] = rgb[2]; cells[q + 3] = hot;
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
    const v = R.quads, radii = Chem.LAYERS.map(name => R.radii[R.style][name].rOut);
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
        // (two numbers in each of these: see the top of the snowflakes' shader)
        let count = 0;
        for (let bit = 0; bit < LAYERS; bit++) count += mask >> bit & 1;
        // (a crystal's stored heat shows as a steady glow, not a flash on each pulse)
        const glow = 2 * count + 0.99 * Math.min(1, sim.crystal[i] * STEADY_GLOW * Math.min(1, sim.bank[i]));
        // its own facets, fixed for its life
        const seed = Math.min(120, Math.round(half * 20)) + 0.999 * ((sim.gene[i] * 53.7 + sim.turn[i] * 7.3) % 1);
        // 9: far outside the sprite, so fully shown
        const e = t && (t.from.mask ^ t.to.mask) >> layer & 1 ? waveRadius(t, sim.progress[i]) : 9;
        // the quad covers only as much of the sprite as this layer's drawing reaches now
        const cover = Math.min(radii[layer], e + SOFT);
        if (cover <= 0.02) continue;
        for (let corner = 0; corner < 6; corner++) {
          const lx = CORNERS[corner * 2] * cover, ly = CORNERS[corner * 2 + 1] * cover;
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
      gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, R.height.tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uGround, 8);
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
      gl.uniform3f(u.uFloor, Palette.colours.water[0] / 255, Palette.colours.water[1] / 255, Palette.colours.water[2] / 255);
      // the blooms going on (as the snowflakes' shader was last given them), to stain the sea
      if (!R.gradTex) blooms.gradients([]);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.gradTex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uGradients, 2);
      gl.uniform1f(u.uTime, seconds); gl.uniform1f(u.uUnitPx, R.unit * R.dpr);
      gl.uniform2f(u.uDrift, R.camPx[0], -R.camPx[1]);
      gl.uniform1i(u.uBlooms, blooms.going);
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, R.noiseTex);
      gl.uniform1i(u.uNoise, 7);
      gl.activeTexture(gl.TEXTURE0);
      if (blooms.going) { gl.uniform4fv(u.uBloomAt, blooms.at); gl.uniform4fv(u.uBloomIs, blooms.is); }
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

    // Now the features, stage by stage. First what they all go by this frame.
    ctx.sim = sim; ctx.seconds = seconds; ctx.frame = R.frame; ctx.paused = !stepping;
    // the wrapped copies of the vessel that reach onto the screen: a copy with
    // its corner at (ox, oy) from the screen's is drawn from the origin (-ox, -oy)
    const px = R.unit * R.dpr, wrap = (v, size) => v - Math.floor(v / size) * size;
    const left = wrap(R.camPx[0] / px, sim.width), top = wrap(R.camPx[1] / px, sim.height);
    R.ncopies = 0;
    for (let j = -1; j <= 1; j++) {
      const oy = -top + j * sim.height;
      if (oy > R.H / R.unit + COPY_MARGIN || oy + sim.height < -COPY_MARGIN) continue;
      for (let i = -1; i <= 1; i++) {
        const ox = -left + i * sim.width;
        if (ox > R.W / R.unit + COPY_MARGIN || ox + sim.width < -COPY_MARGIN) continue;
        R.copies[R.ncopies * 2] = -ox; R.copies[R.ncopies * 2 + 1] = -oy; R.ncopies++;
      }
    }
    // the ground starts level every frame; features raise and lower it
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.height.fbo);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let k = 0; k < World.STAGES.length; k++) {
      World.draw(World.STAGES[k], ctx);
      // whatever a feature left behind, the next stage starts from the same place
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, R.fw, R.fh);
      gl.enable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }

  // The snowflakes: a feature like any other, in the 'flakes' stage. Tier by
  // tier; before each tier the tier() hooks run (that is where the shadows
  // are drawn), then the tier itself.
  const DEEP_GRAINS = new Float32Array(Chem.LAYERS.length * 3);     // the snowflakes' own grains: the layers' colours, darker

  // Take the colours from the Palette: now, and again whenever it changes.
  function recolour() {
    [...Chem.LAYERS, 'water'].forEach((name, k) => {
      const deep = Palette.colours[name], grey = 0.299 * deep[0] + 0.587 * deep[1] + 0.114 * deep[2];
      DEEP[name] = deep.slice();
      // the ink that deepens to it (see palette.js), for the map and the features
      RGB[name] = deep.map(c => Math.max(0, Math.min(255, grey / 0.86 + (c - grey) / 0.86 / 1.7)));
      if (k < Chem.LAYERS.length) for (let ch = 0; ch < 3; ch++) DEEP_GRAINS[k * 3 + ch] = deep[ch] / 255 * GRAIN_DEPTH;
    });
    // the map's little drawings, re-inked
    for (const style of Object.values(R.thumbs)) {
      for (const [name, canvas] of Object.entries(style)) {
        const g = canvas.getContext('2d');
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = `rgb(${RGB[name].map(Math.round).join(',')})`;
        g.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    if (R.gl) flood();                                 // the static starts again in the new colours
  }
  recolour();

  World.add({
    id: 'snowflakes', name: 'Snowflakes', stage: 'flakes', order: 50,
    draw(c) {
      const gl = R.gl, P = R.programs, sim = c.sim;
      const verts = buildQuads(sim);
      if (!verts) return;
      const u = P.flake.uniforms;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.layerTex[R.style]);
      gl.useProgram(P.flake.prog);
      gl.uniform1i(u.uLayers, 0);
      gl.uniform2f(u.uLift, 0, 0);
      gl.uniform1f(u.uTime, c.seconds); gl.uniform1f(u.uWaterScale, 1 / (WATER_SPAN * R.unit * R.dpr));
      gl.uniform1f(u.uWater, World.isOn('water') ? 1 : 0);
      gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, R.height.tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uGround, 8); gl.uniform2f(u.uScreen, R.fw, R.fh);
      gl.uniform2f(u.uDrift, R.camPx[0], -R.camPx[1]);
      gl.uniform3fv(u.uDeep, DEEP_GRAINS);
      gl.uniform1ui(u.uFrame, R.frame);
      // blooms: the way along each shape, the gradients, and those going on
      if (!R.gradTex) blooms.gradients([]);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.alongTex[R.style]);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.gradTex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uAlong, 3); gl.uniform1i(u.uGradients, 2);
      gl.uniform1f(u.uUnitPx, R.unit * R.dpr);
      const going = blooms.pack(c);
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, blooms.tiles);
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, R.noiseTex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uTiles, 6); gl.uniform1i(u.uNoise, 7);
      if (going) { gl.uniform4fv(u.uBloomAt, blooms.at); gl.uniform4fv(u.uBloomIs, blooms.is); }
      gl.bindVertexArray(R.quadVao); gl.bindBuffer(gl.ARRAY_BUFFER, R.quadBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, R.quads.subarray(0, verts * 10), gl.DYNAMIC_DRAW);
      for (let tier = 0; tier < Chem.LAYERS.length; tier++) {
        const first = R.tiers[tier], n = R.tiers[tier + 1] - first;
        if (!n) continue;
        c.tier.index = tier; c.tier.first = first; c.tier.count = n;
        World.run('tier', tier, c);
        // a hook may have changed any of these
        gl.useProgram(P.flake.prog);
        gl.bindVertexArray(R.quadVao);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.layerTex[R.style]);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);      // a layer shows by its share of each pixel
        gl.uniform1f(u.uTier, tier);
        gl.drawArrays(gl.TRIANGLES, first, n);
      }
    },
  });

  // The light through rippling water that plays on the snowflakes. It is part
  // of the snowflakes' own shader (WATER, above); this is its switch.
  World.add({ id: 'water', name: 'Light through water', stage: 'flakes', order: 60 });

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

  return { loadImages, init, layout, bind, flood, sharpen, scale, look, draw, kit, ctx, drawMap, setStyle, toVessel, R };
})();
