'use strict';
// The five layers, formalised.
//
// Each drawing on the original sheet is redrawn here as exact geometry: one
// motif, repeated eight times around the centre, with fixed line weights. The
// proportions follow the hand-drawn layers (how far each reaches, what sits
// inside what), so stacking these gives the same nine figures as the sheet.
//
// Coordinates: the centre is (0, 0), the sprite's edge is at 1, and each motif
// is drawn pointing up (towards -y) before being turned into place.

const Shapes = (() => {
  const TAU = Math.PI * 2;

  // The ink of each layer.
  const RGB = {
    corona:  [246, 240, 96],
    burst:   [58, 142, 60],
    lattice: [168, 230, 165],
    web:     [156, 80, 210],
    star:    [220, 180, 245],
  };

  // Draw `motif` eight times around the centre. `turn` offsets the whole ring.
  function eightfold(g, motif, turn = 0) {
    for (let k = 0; k < 8; k++) {
      g.save();
      g.rotate(turn + k * TAU / 8);
      motif(g);
      g.restore();
    }
  }

  const line = (g, x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

  const DRAW = {
    // Dark green burst: a hub with rays in a fixed rhythm of lengths (long, short, medium, short).
    burst(g) {
      const rays = [[0, 0.48, 0.034], [11.25, 0.3, 0.022], [22.5, 0.4, 0.03], [33.75, 0.3, 0.022]];
      eightfold(g, () => {
        for (const [deg, reach, half] of rays) {
          g.save();
          g.rotate(deg * Math.PI / 180);
          g.beginPath(); g.moveTo(-half, -0.04); g.lineTo(0, -reach); g.lineTo(half, -0.04); g.closePath(); g.fill();
          g.restore();
        }
      });
      g.beginPath(); g.arc(0, 0, 0.05, 0, TAU); g.fill();
    },

    // Light green lattice: an octagon inside eight bars, a comb at every corner.
    lattice(g) {
      const corner = TAU / 16;
      g.lineWidth = 0.05;
      g.beginPath();                                    // inner octagon
      for (let k = 0; k < 8; k++) {
        const a = corner + k * TAU / 8;
        g[k ? 'lineTo' : 'moveTo'](Math.sin(a) * 0.31, -Math.cos(a) * 0.31);
      }
      g.closePath(); g.stroke();
      g.lineWidth = 0.056;
      eightfold(g, () => line(g, -0.15, -0.445, 0.15, -0.445));   // outer bars, open at the corners
      g.lineWidth = 0.036;
      eightfold(g, () => {                              // combs
        line(g, -0.088, -0.5, 0.088, -0.5);
        for (const [x, tip] of [[-0.078, 0.655], [-0.026, 0.71], [0.026, 0.71], [0.078, 0.655]]) line(g, x, -0.5, x, -tip);
      }, corner);
    },

    // Purple web: three sagging rings, an arrowhead at every point.
    web(g) {
      const corner = TAU / 16;
      const ring = (r, sag, weight) => {
        g.lineWidth = weight;
        g.beginPath();
        for (let k = 0; k <= 8; k++) {
          const a = k * TAU / 8, x = Math.sin(a) * r, y = -Math.cos(a) * r;
          if (!k) { g.moveTo(x, y); continue; }
          const m = a - corner;                         // each side sags towards the centre
          g.quadraticCurveTo(Math.sin(m) * r * sag, -Math.cos(m) * r * sag, x, y);
        }
        g.closePath(); g.stroke();
      };
      ring(0.66, 0.72, 0.054); ring(0.46, 0.7, 0.048); ring(0.27, 0.68, 0.042);
      const arrow = (r, size, weight) => {
        g.lineWidth = weight;
        eightfold(g, () => {
          g.beginPath(); g.moveTo(-size, -r + size * 0.9); g.lineTo(0, -r - size * 0.35); g.lineTo(size, -r + size * 0.9); g.stroke();
        });
      };
      arrow(0.69, 0.085, 0.048); arrow(0.485, 0.062, 0.042);
      g.lineWidth = 0.036;
      eightfold(g, () => line(g, 0, -0.27, 0, -0.46));  // threads between the inner rings
      g.beginPath(); g.arc(0, 0, 0.05, 0, TAU); g.fill();
    },

    // Lilac star: eight barbed arms, each ending in an arrowhead.
    star(g) {
      eightfold(g, () => {
        g.lineWidth = 0.062;
        line(g, 0, -0.04, 0, -0.67);
        g.lineWidth = 0.044;
        for (const [at, reach] of [[0.2, 0.125], [0.32, 0.115], [0.44, 0.1], [0.55, 0.08]]) {
          line(g, 0, -at, -reach, -at - reach * 0.75);
          line(g, 0, -at, reach, -at - reach * 0.75);
        }
        g.beginPath(); g.moveTo(-0.075, -0.645); g.lineTo(0, -0.775); g.lineTo(0.075, -0.645); g.closePath(); g.fill();
      });
      g.beginPath(); g.arc(0, 0, 0.065, 0, TAU); g.fill();
    },

    // Yellow corona: a ring of eight four-pointed stars, one between each pair of arms.
    corona(g) {
      g.lineWidth = 0.048;
      eightfold(g, () => {
        const c = 0.735, waist = 0.03;
        const tips = [[0, -0.2], [0.14, 0.01], [0, 0.125], [-0.14, 0.01]];
        g.beginPath();
        tips.forEach(([x, y], k) => {
          const a = (k + 0.5) * TAU / 4;                // the pinch between this tip and the next
          const [nx, ny] = tips[(k + 1) % 4];
          if (!k) g.moveTo(x, -c + y);
          g.quadraticCurveTo(Math.sin(a) * waist, -c - Math.cos(a) * waist, nx, -c + ny);
        });
        g.closePath(); g.stroke();
        g.beginPath(); g.arc(0, -c, 0.03, 0, TAU); g.fill();
      }, TAU / 16);
    },
  };

  // Draw layer `name` in white on a transparent square of `px` pixels.
  function draw(name, g, px) {
    g.save();
    g.clearRect(0, 0, px, px);
    g.translate(px / 2, px / 2);
    g.scale(px / 2, px / 2);
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineCap = 'round'; g.lineJoin = 'round';
    DRAW[name](g);
    g.restore();
  }

  return { RGB, draw, NAMES: Object.keys(DRAW) };
})();

if (typeof module !== 'undefined') module.exports = Shapes;
