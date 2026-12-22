'use strict';
// Drawing, in WebGL2. Four things live here:
//
//   1. the STATIC — the voter-model churn from the interplanetary repo, run on
//      the GPU so every screen pixel is its own grain. Each frame a pixel may
//      steal the colour of a random pixel nearby, or be re-seeded from the
//      particle nearest to it. Seeds run from the layer's colour through
//      lighter pastels to white — never darker — and whiter where it is hot.
//   2. the METAL — each layer's opacity becomes a height map, the height map a
//      normal map, and every snowflake is lit live by ONE light shared by the
//      whole screen. The light swings slowly along a parabola overhead.
//   3. the CRYSTALS — faint bonds between the members of a crystal, brightening
//      on each pulse.
//   4. the STATE MAP — every state, the energy it stores, every transition.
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
  const LIGHT_SECONDS = 50;   // the light's swing along its arc, there and back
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
    cellsTex: null, cells: null, owner: null, ownerDist: null,
    style: 'stylised', layerTex: {}, radii: {}, thumbs: {},
    quads: new Float32Array(0), quadBuffer: null, quadVao: null,
    lines: new Float32Array(0), lineBuffer: null, lineVao: null,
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
      if (u < uReseed) {
        vec2 q = gl_FragCoord.xy + inDisc(h.y, uSmear);   // smeared, so nothing has an edge
        ivec2 cell = clamp(ivec2(vec2(q.x, float(uSize.y) - q.y) / uCellPx), ivec2(0), uGrid - 1);
        vec4 seed = texelFetch(uCells, ivec2(cell.x * 4 + int(h.z & 3u), cell.y), 0);
        // from the colour, through pastels, to white; heat pushes every grain lighter
        float pale = float[8](0.0, 0.0, 0.0, 0.18, 0.18, 0.42, 0.68, 0.94)[(h.z >> 2u) & 7u];
        pale += (1.0 - pale) * 0.55 * seed.a;
        colour = vec4(mix(seed.rgb, vec3(1.0), pale), 1.0);
      } else if (u < uReseed + uSteal) {
        ivec2 from = clamp(p + ivec2(round(inDisc(h.y, uStealRadius))), ivec2(0), uSize - 1);
        colour = texelFetch(uPrev, from, 0);
      } else {
        colour = texelFetch(uPrev, p, 0);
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
    in vec2 aPos, aLocal, aTurn;
    in float aLayer, aEdge, aGlow;
    out vec2 vLocal, vTurn;
    out float vLayer, vEdge, vGlow;
    void main() {
      vLocal = aLocal; vTurn = aTurn; vLayer = aLayer; vEdge = aEdge; vGlow = aGlow;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`;

  const FLAKE_FRAG = `#version 300 es
    precision highp float; precision highp sampler2DArray;
    uniform sampler2DArray uLayers;   // rg: surface normal, b: shade, a: opacity
    uniform vec3 uLight;              // the one light, in screen space (y down, z towards the eye)
    uniform vec3 uInk[5];
    in vec2 vLocal, vTurn;
    in float vLayer, vEdge, vGlow;
    out vec4 colour;
    void main() {
      vec4 t = texture(uLayers, vec3(vLocal * 0.5 + 0.5, vLayer));
      float a = t.a * (1.0 - smoothstep(vEdge - ${SOFT.toFixed(2)}, vEdge + ${SOFT.toFixed(2)}, length(vLocal)));
      if (a < 0.004) discard;
      // the sprite is turned, so turn its normals with it: the light stays put
      vec2 slope = t.rg * 2.0 - 1.0;
      vec2 turned = vec2(slope.x * vTurn.x - slope.y * vTurn.y, slope.x * vTurn.y + slope.y * vTurn.x);
      vec3 n = normalize(vec3(turned, sqrt(max(0.05, 1.0 - dot(slope, slope)))));
      float lit = max(dot(n, uLight), 0.0);
      float shine = pow(max(dot(n, normalize(uLight + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
      vec3 ink = uInk[int(vLayer + 0.5)] * (0.7 + 0.3 * t.b);
      vec3 metal = ink * (0.34 + 0.86 * lit) + mix(ink, vec3(1.0), 0.85) * shine;
      metal *= mix(0.42, 1.0, smoothstep(0.2, 0.8, t.a));   // a dark rim, so it reads on static of its own colour
      metal = mix(metal, vec3(1.0), vGlow * 0.55);
      colour = vec4(metal * a, a);
    }`;

  const LINE_VERT = `#version 300 es
    in vec2 aPos; in vec4 aColour;
    out vec4 vColour;
    void main() { vColour = aColour; gl_Position = vec4(aPos, 0.0, 1.0); }`;
  const LINE_FRAG = `#version 300 es
    precision highp float;
    in vec4 vColour; out vec4 colour;
    void main() { colour = vColour; }`;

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
      line: program(gl, LINE_VERT, LINE_FRAG),
    };
    R.blank = gl.createVertexArray();
    const q = stream(gl, R.programs.flake.prog, [['aPos', 2], ['aLocal', 2], ['aTurn', 2], ['aLayer', 1], ['aEdge', 1], ['aGlow', 1]]);
    R.quadVao = q.vao; R.quadBuffer = q.buffer;
    const l = stream(gl, R.programs.line.prog, [['aPos', 2], ['aColour', 4]]);
    R.lineVao = l.vao; R.lineBuffer = l.buffer;
    R.cellsTex = gl.createTexture();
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

  // Turn the five drawings of a style into one texture: opacity becomes a
  // height map (a tight blur for the bevel, a wide one for the body), and the
  // height map's slope becomes the surface normal the light plays on.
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
      const r1 = Math.max(1, Math.round(px / 150));
      const tight = boxBlur(boxBlur(alpha, px, px, r1), px, px, r1);
      const wide = boxBlur(boxBlur(alpha, px, px, r1 * 3), px, px, r1 * 3);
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
          data[base + q + 2] = 255 * shade; data[base + q + 3] = 255 * alpha[j];
          if (alpha[j] > 0.16) {
            const rr = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
            if (rr < rIn) rIn = rr;
            if (rr > rOut) rOut = rr;
          }
          // the same lighting as the shader, once, under a fixed light, for the state map
          const lit = Math.max(0, nx * -0.42 + ny * -0.55 + nz * 0.72);
          const shine = Math.pow(Math.max(0, nx * -0.226 + ny * -0.297 + nz * 0.928), 40);
          for (let c = 0; c < 3; c++) {
            const k = ink[c] / 255 * (0.7 + 0.3 * shade);
            const rim = 0.42 + 0.58 * ease(Math.min(1, Math.max(0, (alpha[j] - 0.2) / 0.6)));
            thumb.data[q + c] = Math.min(255, 255 * rim * (k * (0.34 + 0.86 * lit) + (k + (1 - k) * 0.85) * shine));
          }
          thumb.data[q + 3] = 255 * alpha[j];
        }
      }
      R.radii[style][name] = { rIn: Math.max(0, rIn - 0.03), rOut: Math.min(1, rOut + 0.03) };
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
  // spacing is. There is no grid: particles sit wherever the vessel put them.
  function layout(density) {
    const gl = R.gl;
    R.W = innerWidth; R.H = innerHeight;
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.unit = Math.max(64, Math.min(R.W, R.H) / density);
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
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    R.flip = 0;
    return { width: R.W / R.unit, height: R.H / R.unit };
  }

  // Tie the static to a vessel, and start it as the one colour everything begins in.
  function bind(sim) {
    const gl = R.gl;
    R.cells = new Uint8Array(sim.gw * 4 * sim.gh * 4);
    R.owner = new Int16Array(sim.gw * sim.gh);
    R.ownerDist = new Float32Array(sim.gw * sim.gh);
    gl.bindTexture(gl.TEXTURE_2D, R.cellsTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sim.gw * 4, sim.gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    flood();
  }

  // Re-seed every pixel on the next frame.
  function flood() { R.flood = true; }

  // ---------------------------------------------------------------- per frame

  const ease = p => p * p * (3 - 2 * p);

  // The one light. It swings from one side to the other and back along a
  // parabola overhead — highest in the middle, lowest at the ends — easing at
  // each end, the way a pendulum does.
  function lightAt(seconds) {
    const u = Math.sin(6.2831853 * seconds / LIGHT_SECONDS);     // -1 .. 1 along the arc
    const x = 0.7 * u, y = -(0.12 + 0.55 * (1 - u * u)), z = 0.62;
    const len = Math.hypot(x, y, z);
    return [x / len, y / len, z / len];
  }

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
    const { gw, gh, cap } = sim, cell = Sim.CELL, cells = R.cells;
    R.owner.fill(-1); R.ownerDist.fill(Infinity);
    for (let i = 0; i < cap; i++) {
      const t = sim.trans[i];
      if (sim.absent[i] && !t) continue;
      const coming = t && t.from === Sim.VOID, going = t && t.to === Sim.VOID;
      // its colour reaches as far as it does, growing in and shrinking out with it
      const there = coming ? ease(sim.progress[i]) : going ? 1 - ease(sim.progress[i]) : 1;
      const reach = 0.6 * sim.size[i] * there;
      const x0 = Math.max(0, Math.floor((sim.x[i] - reach) / cell)), x1 = Math.min(gw - 1, Math.floor((sim.x[i] + reach) / cell));
      const y0 = Math.max(0, Math.floor((sim.y[i] - reach) / cell)), y1 = Math.min(gh - 1, Math.floor((sim.y[i] + reach) / cell));
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const d = Math.hypot((gx + 0.5) * cell - sim.x[i], (gy + 0.5) * cell - sim.y[i]);
          if (d < reach + cell * 0.5 && d < R.ownerDist[gy * gw + gx]) { R.ownerDist[gy * gw + gx] = d; R.owner[gy * gw + gx] = i; }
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
      for (let k = 0; k < 4; k++) {
        const rgb = DEEP[layers[k % layers.length]], q = (c * 4 + k) * 4;
        cells[q] = rgb[0]; cells[q + 1] = rgb[1]; cells[q + 2] = rgb[2]; cells[q + 3] = hot;
      }
    }
  }

  function grow(array, floats) {
    return array.length >= floats ? array : new Float32Array(Math.ceil(floats * 1.5));
  }

  // One quad per layer per particle, bottom layer first.
  function buildQuads(sim) {
    const radii = R.radii[R.style];
    R.quads = grow(R.quads, sim.cap * Chem.LAYERS.length * 54);
    const v = R.quads, sx = 2 * R.unit / R.W, sy = 2 * R.unit / R.H;
    let n = 0;
    for (let i = 0; i < sim.cap; i++) {
      const t = sim.trans[i];
      if (sim.absent[i] && !t) continue;
      const cos = Math.cos(sim.turn[i]), sin = Math.sin(sim.turn[i]);
      const half = FLAKE_SIZE * sim.size[i] / 2;
      const glow = sim.crystal[i] * Sim.pulse(sim, i) * Math.min(1, sim.bank[i]);
      const mask = t ? t.from.mask | t.to.mask : Chem.STATES[sim.state[i]].mask;
      const moving = t ? t.from.mask ^ t.to.mask : 0;
      const edge = t ? waveRadius(t, sim.progress[i]) : 9;
      for (let layer = 0; layer < Chem.LAYERS.length; layer++) {
        if (!(mask >> layer & 1)) continue;
        const e = moving >> layer & 1 ? edge : 9;       // 9: far outside the sprite, so fully shown
        for (const [lx, ly] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
          const px = sim.x[i] + half * (lx * cos - ly * sin), py = sim.y[i] + half * (lx * sin + ly * cos);
          v[n++] = px * sx - 1; v[n++] = 1 - py * sy;
          v[n++] = lx; v[n++] = ly; v[n++] = cos; v[n++] = sin;
          v[n++] = layer; v[n++] = e; v[n++] = glow;
        }
      }
    }
    return n / 9;
  }

  // A thin bond between every two crystal members close enough to count as
  // neighbours: deep indigo at rest, flashing white as their pulse passes.
  function buildBonds(sim) {
    const reach = Sim.CRYSTAL_RADIUS, sx = 2 * R.unit / R.W, sy = 2 * R.unit / R.H;
    const thin = 0.9 / R.unit;                        // half a line's width at rest, in spacings
    let n = 0;
    const members = [];
    for (let i = 0; i < sim.cap; i++) if (!sim.absent[i] && sim.crystal[i] > 0.05) members.push(i);
    R.lines = grow(R.lines, members.length * 8 * 36);
    const v = R.lines;
    for (let a = 0; a < members.length; a++) {
      for (let b = a + 1; b < members.length; b++) {
        const i = members[a], j = members[b];
        const dx = sim.x[j] - sim.x[i], dy = sim.y[j] - sim.y[i], d = Math.hypot(dx, dy);
        if (d > reach || d < 1e-6 || n + 36 > v.length) continue;
        const beat = Math.max(Sim.pulse(sim, i), Sim.pulse(sim, j)) * Math.min(1, sim.bank[i] + sim.bank[j]);
        const alpha = Math.min(sim.crystal[i], sim.crystal[j]) * (0.62 + 0.3 * beat);
        const wide = thin * (1 + 1.2 * beat);
        const ox = -dy / d * wide, oy = dx / d * wide;
        const red = (0.16 + 0.84 * beat) * alpha, green = (0.1 + 0.9 * beat) * alpha, blue = (0.34 + 0.66 * beat) * alpha;
        for (const [end, side] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
          v[n++] = (sim.x[i] + dx * end + ox * side) * sx - 1; v[n++] = 1 - (sim.y[i] + dy * end + oy * side) * sy;
          v[n++] = red; v[n++] = green; v[n++] = blue; v[n++] = alpha;   // premultiplied
        }
      }
    }
    return n / 6;
  }

  // Step the static, then draw it, the bonds and the snowflakes.
  function draw(sim, seconds, stepping) {
    const gl = R.gl, P = R.programs;
    gl.viewport(0, 0, R.fw, R.fh);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(R.blank);

    if (stepping || R.flood) {
      tune(sim);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.cellsTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sim.gw * 4, sim.gh, gl.RGBA, gl.UNSIGNED_BYTE, R.cells);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.field[R.flip].tex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.field[1 - R.flip].fbo);
      const u = P.step.uniforms;
      gl.useProgram(P.step.prog);
      gl.uniform1i(u.uPrev, 0); gl.uniform1i(u.uCells, 1);
      gl.uniform2i(u.uSize, R.fw, R.fh); gl.uniform2i(u.uGrid, sim.gw, sim.gh);
      gl.uniform1f(u.uCellPx, Sim.CELL * R.unit * R.dpr);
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
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);     // everything is premultiplied

    const bonds = buildBonds(sim);
    if (bonds) {
      gl.useProgram(P.line.prog);
      gl.bindVertexArray(R.lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, R.lineBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, R.lines.subarray(0, bonds * 6), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, bonds);
    }

    const verts = buildQuads(sim);
    if (verts) {
      const u = P.flake.uniforms;
      gl.useProgram(P.flake.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.layerTex[R.style]);
      gl.uniform1i(u.uLayers, 0);
      gl.uniform3fv(u.uLight, lightAt(seconds));
      gl.uniform3fv(u.uInk, Chem.LAYERS.flatMap(name => RGB[name].map(c => c / 255)));
      gl.bindVertexArray(R.quadVao); gl.bindBuffer(gl.ARRAY_BUFFER, R.quadBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, R.quads.subarray(0, verts * 9), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, verts);
    }
    gl.bindVertexArray(null);
  }

  // screen px -> vessel coordinates, in spacings
  function toVessel(x, y) { return [x / R.unit, y / R.unit]; }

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

  return { loadImages, init, layout, bind, flood, draw, drawMap, setStyle, toVessel, lightAt, R };
})();
