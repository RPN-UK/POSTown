// PT.glyphs: the trade sign on each shop front, one small picture per trade (GDD 16).
// Never a red cross for the chemist. Drawn around (x, y) in a box of side s.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, TAU = P.TAU;
  const { box, disc, oval, poly, line, shade } = P;
  const K = C.ink;

  const DRAW = {
    cafe(c, x, y, s) {
      box(c, x - s * 0.5, y - s * 0.14, s * 0.78, s * 0.6, s * 0.24, K);
      disc(c, x + s * 0.34, y + s * 0.12, s * 0.17, null, K, s * 0.11);
      line(c, [x - s * 0.24, y - s * 0.5, x - s * 0.14, y - s * 0.32], K, s * 0.1);
      line(c, [x + s * 0.06, y - s * 0.5, x + s * 0.16, y - s * 0.32], K, s * 0.1);
    },
    tearoom(c, x, y, s) {
      oval(c, x - s * 0.02, y + s * 0.12, s * 0.38, s * 0.32, K);
      line(c, [x + s * 0.3, y + s * 0.02, x + s * 0.56, y - s * 0.2], K, s * 0.13);
      disc(c, x - s * 0.38, y + s * 0.1, s * 0.18, null, K, s * 0.1);
      box(c, x - s * 0.2, y - s * 0.3, s * 0.36, s * 0.12, s * 0.05, K);
      disc(c, x - s * 0.02, y - s * 0.38, s * 0.08, K);
    },
    barber(c, x, y, s) {
      line(c, [x - s * 0.22, y + s * 0.18, x + s * 0.42, y - s * 0.46], K, s * 0.12);
      line(c, [x + s * 0.22, y + s * 0.18, x - s * 0.42, y - s * 0.46], K, s * 0.12);
      disc(c, x - s * 0.3, y + s * 0.3, s * 0.15, null, K, s * 0.11);
      disc(c, x + s * 0.3, y + s * 0.3, s * 0.15, null, K, s * 0.11);
    },
    corner(c, x, y, s) {
      poly(c, [x - s * 0.55, y - s * 0.04, x + s * 0.55, y - s * 0.04, x + s * 0.34, y + s * 0.5, x - s * 0.34, y + s * 0.5], K);
      c.beginPath(); c.arc(x, y - s * 0.04, s * 0.32, Math.PI, TAU); c.strokeStyle = K; c.lineWidth = s * 0.12; c.stroke();
    },
    florist(c, x, y, s) {
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5 - 1.57;
        disc(c, x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3, s * 0.22, C.bad);
      }
      disc(c, x, y, s * 0.2, C.sun);
    },
    grocer(c, x, y, s) {
      const leaf = shade(C.grass, 0.45);
      poly(c, [x - s * 0.34, y - s * 0.18, x + s * 0.2, y - s * 0.3, x - s * 0.22, y + s * 0.56], OWN.nimbus.c);
      line(c, [x - s * 0.06, y - s * 0.24, x + s * 0.08, y - s * 0.55], leaf, s * 0.15);
      line(c, [x - s * 0.06, y - s * 0.24, x + s * 0.36, y - s * 0.4], leaf, s * 0.15);
    },
    records(c, x, y, s) { disc(c, x, y, s * 0.52, K); disc(c, x, y, s * 0.19, C.sun); disc(c, x, y, s * 0.05, K); },
    pet(c, x, y, s) {
      oval(c, x, y + s * 0.18, s * 0.34, s * 0.28, K);
      disc(c, x - s * 0.4, y - s * 0.08, s * 0.14, K); disc(c, x - s * 0.15, y - s * 0.34, s * 0.14, K);
      disc(c, x + s * 0.15, y - s * 0.34, s * 0.14, K); disc(c, x + s * 0.4, y - s * 0.08, s * 0.14, K);
    },
    chippy(c, x, y, s) {
      oval(c, x - s * 0.1, y, s * 0.44, s * 0.28, K);
      poly(c, [x + s * 0.24, y, x + s * 0.6, y - s * 0.3, x + s * 0.6, y + s * 0.3], K);
      disc(c, x - s * 0.32, y - s * 0.06, s * 0.08, C.paper);
    },
    icecream(c, x, y, s) {
      poly(c, [x - s * 0.3, y, x + s * 0.3, y, x, y + s * 0.62], shade(C.gold, 0.25));
      disc(c, x, y - s * 0.18, s * 0.34, OWN.flux.c); disc(c, x - s * 0.1, y - s * 0.28, s * 0.08, C.paper);
    },
    bikes(c, x, y, s) {
      disc(c, x, y, s * 0.45, null, K, s * 0.13);
      for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3 + 0.5;
        line(c, [x, y, x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.4], K, s * 0.08);
      }
    },
    deli(c, x, y, s) {
      poly(c, [x - s * 0.52, y + s * 0.36, x - s * 0.52, y - s * 0.04, x + s * 0.5, y - s * 0.4, x + s * 0.52, y + s * 0.36],
        C.gold, K, s * 0.08);
      disc(c, x - s * 0.2, y + s * 0.14, s * 0.11, K); disc(c, x + s * 0.22, y + s * 0.02, s * 0.09, K);
    },
    bakery(c, x, y, s) {
      oval(c, x, y + s * 0.04, s * 0.58, s * 0.36, shade(C.gold, 0.35));
      for (let i = -1; i < 2; i++) {
        line(c, [x + i * s * 0.26 - s * 0.07, y + s * 0.08, x + i * s * 0.26 + s * 0.06, y - s * 0.18], C.paper, s * 0.1);
      }
    },
    chemist(c, x, y, s) {
      c.save(); c.translate(x, y); c.rotate(-0.72);
      box(c, -s * 0.6, -s * 0.25, s * 1.2, s * 0.5, s * 0.25, K); box(c, 0, -s * 0.15, s * 0.5, s * 0.3, s * 0.15, C.glass);
      c.restore();
    },
    books(c, x, y, s) {
      poly(c, [x, y - s * 0.28, x - s * 0.56, y - s * 0.44, x - s * 0.56, y + s * 0.3, x, y + s * 0.46], K);
      poly(c, [x, y - s * 0.28, x + s * 0.56, y - s * 0.44, x + s * 0.56, y + s * 0.3, x, y + s * 0.46], C.road);
    },
    hardware(c, x, y, s) {
      line(c, [x - s * 0.34, y + s * 0.42, x + s * 0.1, y - s * 0.06], shade(C.gold, 0.4), s * 0.18);
      poly(c, [x - s * 0.1, y - s * 0.42, x + s * 0.52, y + s * 0.02, x + s * 0.34, y + s * 0.26, x - s * 0.28, y - s * 0.18], K);
    },
    toys(c, x, y, s) {
      poly(c, [x, y - s * 0.56, x + s * 0.4, y - s * 0.1, x, y + s * 0.3, x - s * 0.4, y - s * 0.1], C.bad);
      line(c, [x, y - s * 0.56, x, y + s * 0.3], C.paper, s * 0.06);
      line(c, [x, y + s * 0.3, x + s * 0.14, y + s * 0.44, x - s * 0.02, y + s * 0.56], K, s * 0.08);
    },
    wine(c, x, y, s) {
      box(c, x - s * 0.2, y - s * 0.12, s * 0.4, s * 0.66, s * 0.1, K);
      box(c, x - s * 0.08, y - s * 0.54, s * 0.16, s * 0.46, s * 0.05, K);
      box(c, x - s * 0.14, y + s * 0.08, s * 0.28, s * 0.22, 0, C.paper);
    },
    hotel(c, x, y, s) {
      c.beginPath(); c.arc(x, y + s * 0.18, s * 0.46, Math.PI, TAU); c.closePath(); c.fillStyle = shade(C.gold, 0.35); c.fill();
      box(c, x - s * 0.58, y + s * 0.2, s * 1.16, s * 0.18, s * 0.08, K); disc(c, x, y - s * 0.34, s * 0.12, K);
    },
  };
  function trade(c, name, x, y, s) { (DRAW[name] || DRAW.corner)(c, x, y, s); }
  PT.glyphs = Object.freeze({ trade, names: Object.freeze(Object.keys(DRAW)) });
})(globalThis.PT || (globalThis.PT = {}));
