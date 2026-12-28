// PT.cardart: the picture on each card, one per motif (96 x 96 logical). A threat uses the cool sky, never confetti.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, I = PT.icons, S = PT.scenery, L = PT.landmarks, F = PT.fx;
  const { box, disc, oval, line, poly, card, ink, shade, tint, mix, vgrad } = P;

  const ART = {
    cloud(c) {
      const puffs = [[34, 34, 15], [52, 27, 19], [69, 36, 13], [50, 40, 16]];
      for (const q of puffs) disc(c, q[0], q[1] + 3, q[2], ink(0.2));
      for (const q of puffs) disc(c, q[0], q[1], q[2], C.road);
      poly(c, [52, 42, 40, 62, 48, 62, 42, 78, 62, 55, 52, 55, 58, 42], C.sun, C.ink, 1.5);
      card(c, 12, 62, 30, 20, 3, C.paper, 2); box(c, 12, 67, 30, 5, 0, C.ink);
      line(c, [30, 74, 39, 80], C.bad, 3); line(c, [39, 74, 30, 80], C.bad, 3);
    },
    card(c) {
      c.save(); c.translate(48, 48); c.rotate(-0.18);
      card(c, -32, -21, 64, 42, 6, C.you, 4); box(c, -32, -12, 64, 9, 0, C.ink); box(c, -25, 4, 14, 10, 2, C.gold);
      line(c, [-6, 10, 22, 10], C.paper, 3); c.restore();
    },
    coin(c) {
      oval(c, 34, 80, 17, 5, ink(0.2)); oval(c, 63, 80, 17, 5, ink(0.2));
      for (let i = 0; i < 5; i++) F.coin(c, 34, 76 - i * 7, 14, 0);
      for (let i = 0; i < 3; i++) F.coin(c, 63, 76 - i * 7, 14, 0);
      F.coin(c, 60, 34, 17, 0.4);
    },
    shop(c) {
      box(c, 20, 42, 56, 40, 2, C.walls[0], ink(0.5), 1.2);
      poly(c, [24, 20, 72, 20, 80, 42, 16, 42], C.roofs[0], ink(0.5), 1.2);
      for (let i = 0; i < 6; i++) {
        box(c, 17 + i * 10.4, 42, 10.4, 9, 0, i % 2 ? C.paper : C.you);
        disc(c, 22.2 + i * 10.4, 51, 5.2, i % 2 ? C.paper : C.you);
      }
      box(c, 26, 60, 24, 17, 2, C.glass, C.paper, 2); box(c, 56, 60, 14, 22, 2, shade(C.you, 0.2), C.paper, 2);
    },
    newspaper(c) {
      c.save(); c.translate(48, 50); c.rotate(-0.12);
      card(c, -30, -34, 60, 66, 3, C.paper, 4); box(c, -24, -28, 48, 9, 1, C.ink);
      box(c, -24, -14, 24, 20, 1.5, C.neutral);
      for (let i = 0; i < 6; i++) line(c, [i < 4 ? 5 : -23, -12 + i * 6.4, 23, -12 + i * 6.4], C.muted, 1.8);
      c.restore();
    },
    van(c) {
      box(c, 0, 72, 96, 14, 0, C.road); line(c, [8, 79, 20, 79], C.paper, 2); line(c, [68, 79, 84, 79], C.paper, 2);
      for (let i = 0; i < 3; i++) line(c, [4, 48 + i * 9, 18 - i * 2, 48 + i * 9], C.muted, 2);
      S.van(c, 48, 76, 2.1, 1, 'you');
    },
    suit(c) {
      poly(c, [18, 96, 24, 58, 40, 50, 56, 50, 72, 58, 78, 96], C.ink);
      poly(c, [40, 50, 48, 76, 56, 50], C.paper); poly(c, [46, 54, 50, 54, 52, 74, 48, 80, 44, 74], OWN.titan.c);
      disc(c, 48, 34, 17, C.skin[0]); c.beginPath(); c.arc(48, 31, 18, Math.PI, P.TAU); c.fillStyle = C.hair[3]; c.fill();
      disc(c, 42, 36, 2, C.ink); disc(c, 54, 36, 2, C.ink); line(c, [43, 44, 53, 43], C.ink, 2);
      card(c, 64, 62, 18, 20, 3, C.paper, 2); disc(c, 82, 71, 5, null, C.paper, 2.4); I.emblem(c, 'titan', 73, 72, 5, OWN.titan.c);
    },
    envelope(c) {
      c.save(); c.translate(48, 52); c.rotate(0.08);
      card(c, -34, -23, 68, 46, 4, tint(C.walls[0], 0.2), 4);
      line(c, [-33, -21, 0, 5, 33, -21], shade(C.walls[0], 0.3), 2);
      disc(c, 0, 5, 10, OWN.titan.c); I.emblem(c, 'titan', 0, 6, 5.4, C.paper); c.restore();
    },
    cafe(c) { L.cafe(c, { x: 8, y: 26, w: 84, h: 56 }, false, 0); },
    // not on any card: the café and HQ panels borrow the frame
    cafeOpen(c) { L.cafe(c, { x: 8, y: 26, w: 84, h: 56 }, true, 0); },
    hq(c) { L.hq(c, { x: -29, y: 4, w: 110, h: 88 }, 0, 0, 0); },
  };
  // Draws the motif filling a square of side w at the origin.
  function draw(c, motif, w) {
    const k = w / 96, sad = motif === 'cloud' || motif === 'suit';
    c.save(); c.scale(k, k);
    box(c, 0, 0, 96, 96, 0, vgrad(c, 0, 96, sad ? mix(C.road, C.glass, 0.45) : C.dawn,
      sad ? mix(C.road, C.paper, 0.45) : tint(C.sun, 0.45)));
    oval(c, 48, 92, 62, 18, sad ? mix(C.pave, C.road, 0.2) : C.pave);
    (ART[motif] || ART.shop)(c);
    c.restore();
  }
  PT.cardart = Object.freeze({ draw, motifs: Object.freeze(Object.keys(ART)) });
})(globalThis.PT || (globalThis.PT = {}));
