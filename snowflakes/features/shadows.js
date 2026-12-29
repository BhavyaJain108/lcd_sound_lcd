'use strict';
// Shadows under the snowflakes' layers. Layers stand in tiers: every
// snowflake's lowest layer lies on the surface, its next stands one tier up,
// and so on, and all of one tier is drawn before any of the next. Just before
// a tier is drawn, each of its layers darkens a share of the grains under its
// own blurred outline, shifted the way shadows fall, further for each tier it
// stands above the surface. So a shadow lands on the ground, on lower layers
// of the same snowflake and on lower neighbours, never on anything at its own
// height or above, and a snowflake of many layers stands out of the screen.

(() => {
  const REACH = 0.55;                 // a layer's shadow falls this far from it, spacings, for each tier it stands above the surface
  const RIM = { blur: 3.6, grains: [0.8, 0.22] };   // the shadow close in all round a layer: how blurred, and how solid (and that much more a tier)
  const GRAINS = 1.5;                 // how solid a shadow is: this times the blurred outline is the share of grains it darkens

  World.add({
    id: 'shadows', name: 'Shadows under layers', stage: 'flakes', order: 40,
    init(ctx) {
      const { GLSL, FLAKE_VERT, SOFT } = ctx.kit;
      // the snowflakes' own quads (kit.FLAKE_VERT), shifted by uLift
      this.program = ctx.kit.program(FLAKE_VERT, `${GLSL.HEAD}
    uniform sampler2DArray uLayers;
    uniform uint uFrame;
    uniform vec3 uShade;            // what a shadowed grain keeps of its colour
    uniform float uBlur, uGrains;   // how blurred the outline is, and how solid the shadow
    uniform float uRadii[5];        // how far out each layer's quad reaches on its sprite
    in vec2 vLocal, vTurn;
    in float vLayer, vEdge, vGlow, vSeed;
    out vec4 colour;
    ${GLSL.PCG}
    ${GLSL.GRAINY}
    void main() {
      float outline = texture(uLayers, vec3(vLocal * 0.5 + 0.5, vLayer), uBlur).a;
      // (a blurred outline has not quite gone by the side of its quad: fade it out there, or the quad shows as a square)
      float side = uRadii[int(vLayer + 0.5)];
      float cover = outline * uGrains * (1.0 - smoothstep(0.72 * side, 0.97 * side, max(abs(vLocal.x), abs(vLocal.y))))
                  * (1.0 - smoothstep(vEdge - ${SOFT.toFixed(2)}, vEdge + ${SOFT.toFixed(2)}, length(vLocal)));
      uvec2 p = uvec2(gl_FragCoord.xy);
      uint beat = pcg(uvec3(p, 11u)).x & 3u;
      uvec3 h = pcg(uvec3(p, (uFrame + beat) / 4u * 8u + 5u));
      float shows = grainy(cover, float(h.x) / 4294967296.0);
      if (shows <= 0.003) discard;
      colour = vec4(mix(vec3(1.0), uShade, shows), 1.0);
    }`);
    },
    // Called before each tier is drawn, with the snowflakes' vertex array bound
    // and their layers on texture unit 0.
    tier(tier, ctx) {
      const gl = ctx.gl, u = this.program.uniforms, reach = REACH * (tier + 1) * ctx.unit;   // CSS px
      gl.useProgram(this.program.prog);
      gl.uniform1i(u.uLayers, 0);
      gl.uniform1ui(u.uFrame, ctx.frame);
      const shade = Palette.colours.shadow;
      gl.uniform3f(u.uShade, shade[0] / 255, shade[1] / 255, shade[2] / 255);
      gl.uniform2f(u.uLift, 2 * reach * ctx.light[0] / ctx.W, -2 * reach * ctx.light[1] / ctx.H);
      gl.uniform1f(u.uBlur, 2.5); gl.uniform1f(u.uGrains, GRAINS);
      gl.uniform1fv(u['uRadii[0]'] || u.uRadii, ctx.kit.radii);
      ctx.kit.blend('multiply');
      gl.drawArrays(gl.TRIANGLES, ctx.tier.first, ctx.tier.count);
      // and a soft shadow close in all round it, where it rests on what is below: darker the higher it stands
      gl.uniform2f(u.uLift, 0, 0);
      gl.uniform1f(u.uBlur, RIM.blur); gl.uniform1f(u.uGrains, RIM.grains[0] + RIM.grains[1] * tier);
      gl.drawArrays(gl.TRIANGLES, ctx.tier.first, ctx.tier.count);
    },
  });
})();
