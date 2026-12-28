// PT.props: what a card puts on the town for its week (GDD 5.4): a prop on the shop it names, or a banner over the
// roads for a town-wide card. Props keep clear of the three marks (badge, hearts, tag).
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, I = PT.icons, B = PT.buildings;
  const { box, disc, oval, line, poly, card, ink, lit, shade, tint, mix } = P;

  const SHOP = {
    // the card reader is frozen: the shop goes dark
    dark(c, b) {
      const g = B.geo(b), x = g.bx + g.bw * 0.065, w = g.bw * 0.565, y = g.frontY, h = g.baseY - 3 - g.frontY;
      box(c, x, y, w, h, 1.5, ink(0.78));
      line(c, [x + 3, y + h * 0.3, x + w * 0.3, y + 2], lit(0.18), 2);
      const r = Math.max(5, Math.min(9, h * 0.34));
      disc(c, x + w / 2, y + h / 2, r, C.paper, C.ink, 1);
      line(c, [x + w / 2, y + h / 2 - r * 0.55, x + w / 2, y + h / 2 + r * 0.1], C.bad, 2);
      disc(c, x + w / 2, y + h / 2 + r * 0.52, 1.3, C.bad);
    },
    // market day: balloons tied by the door
    balloons(c, b, t) {
      const x = b.x + b.w * 0.14, y = b.y + b.h * 0.2, r = Math.max(4.2, Math.min(8, b.h * 0.085));
      const cols = [C.bad, C.sun, C.you];
      for (let i = 0; i < 3; i++) {
        const bx = x + (i - 1) * r * 1.35 + (t ? Math.sin(t * 1.4 + i * 2) * 1.1 : 0), by = y + (i === 1 ? -r * 0.55 : r * 0.35);
        line(c, [bx, by + r, x, y + b.h * 0.34], ink(0.45), 0.8);
        oval(c, bx, by, r * 0.86, r, cols[i]);
        disc(c, bx - r * 0.3, by - r * 0.35, r * 0.2, lit(0.75));
        poly(c, [bx - 1.6, by + r + 1.6, bx, by + r - 0.5, bx + 1.6, by + r + 1.6], cols[i]);
      }
    },
    // "pay me today": an envelope hovering over the door
    envelope(c, b, t) {
      const w = Math.max(17, Math.min(30, b.w * 0.22)), h = w * 0.68;
      // over the roof, between your flag and the badge
      const x = b.x + b.w * 0.55 - w / 2, y = b.y + 2 + (t ? Math.sin(t * 2) * 1.4 : 0);
      card(c, x, y, w, h, 2.5, C.paper, 2);
      box(c, x, y, w, h, 2.5, null, ink(0.55), 1);
      line(c, [x + 1.5, y + 2, x + w / 2, y + h * 0.58, x + w - 1.5, y + 2], ink(0.55), 1.1);
      disc(c, x + w / 2, y + h * 0.58, h * 0.2, C.sun, ink(0.5), 0.8);
    },
    // fraud: sparks round the till
    sparks(c, b, t) {
      const g = B.geo(b), x = g.bx + g.bw * 0.46, y = g.frontY + (g.baseY - g.frontY) * 0.3;
      const r = Math.max(4, Math.min(8, b.h * 0.085));
      for (const [dx, dy, k, ph] of [[-1.6, -0.3, 1, 0], [1.2, -1.2, 0.8, 2], [1.6, 0.9, 0.65, 4]]) {
        const spin = t ? Math.sin(t * 1.3 + ph) * 0.35 : 0;
        c.save(); c.translate(x + dx * r, y + dy * r); c.rotate(spin);
        poly(c, P.starPoints(0, 0, r * k, 4, 0.36), C.sun, C.ink, 1);
        c.restore();
      }
    },
    // a one-star review
    onestar(c, b, t) {
      const s = Math.max(5.6, Math.min(9, b.w * 0.075)), w = s * 5 + 8, h = s + 7;
      const x = b.x + b.w * 0.34, y = b.y + 2 + (t ? Math.sin(t * 1.6) * 0.8 : 0);
      poly(c, [x + w * 0.32, y + h - 1, x + w * 0.42, y + h + 5, x + w * 0.56, y + h - 1], C.card);
      card(c, x, y, w, h, h / 2, C.card, 2);
      box(c, x, y, w, h, h / 2, null, ink(0.5), 1);
      for (let i = 0; i < 5; i++) {
        poly(c, P.starPoints(x + 4 + s * (i + 0.5), y + h / 2 + 0.3, s * 0.56, 5, 0.46), i ? C.line : C.gold,
          i ? null : shade(C.gold, 0.5), 0.8);
      }
    },
  };
  function shop(c, b, kind, t) { if (SHOP[kind]) SHOP[kind](c, b, t); }

  // Small pictures for the banner, centred on x,y in a circle of radius r.
  const MOTIF = {
    cloud(c, x, y, r) {
      disc(c, x - r * 0.34, y - r * 0.24, r * 0.3, C.road); disc(c, x + r * 0.06, y - r * 0.4, r * 0.38, C.road);
      disc(c, x + r * 0.42, y - r * 0.2, r * 0.27, C.road); box(c, x - r * 0.66, y - r * 0.26, r * 1.34, r * 0.3, r * 0.15, C.road);
      poly(c, [x + r * 0.2, y - r * 0.16, x - r * 0.34, y + r * 0.36, x - r * 0.04, y + r * 0.34, x - r * 0.22, y + r * 0.82,
        x + r * 0.4, y + r * 0.18, x + r * 0.1, y + r * 0.2], C.sun, C.ink, 0.9);
    },
    card(c, x, y, r) {
      box(c, x - r * 0.66, y - r * 0.44, r * 1.32, r * 0.9, r * 0.14, C.you);
      box(c, x - r * 0.66, y - r * 0.24, r * 1.32, r * 0.22, 0, C.ink);
      box(c, x - r * 0.48, y + r * 0.1, r * 0.3, r * 0.2, 1, C.gold);
    },
    coin(c, x, y, r) { disc(c, x, y, r * 0.62, C.gold, shade(C.gold, 0.5), 1); disc(c, x, y, r * 0.28, tint(C.gold, 0.55)); },
    shop(c, x, y, r) {
      box(c, x - r * 0.5, y - r * 0.1, r, r * 0.66, 0.5, C.walls[0], C.ink, 0.8);
      for (let i = 0; i < 4; i++) box(c, x - r * 0.64 + i * r * 0.32, y - r * 0.56, r * 0.32, r * 0.46, 0, i % 2 ? C.paper : C.bad);
      box(c, x - r * 0.12, y + r * 0.16, r * 0.24, r * 0.4, 0, C.ink);
    },
    newspaper(c, x, y, r) {
      box(c, x - r * 0.56, y - r * 0.6, r * 1.12, r * 1.2, 1, C.paper, C.ink, 0.9);
      box(c, x - r * 0.4, y - r * 0.44, r * 0.8, r * 0.22, 0, C.ink);
      for (let i = 0; i < 3; i++) line(c, [x - r * 0.4, y - r * 0.02 + i * r * 0.2, x + r * 0.4, y - r * 0.02 + i * r * 0.2], C.muted, 0.9);
    },
    van(c, x, y, r) {
      box(c, x - r * 0.68, y - r * 0.4, r * 0.86, r * 0.68, 1.5, mix(C.road, C.paper, 0.2), C.ink, 0.8);
      box(c, x + r * 0.16, y - r * 0.18, r * 0.52, r * 0.46, 1.5, C.road, C.ink, 0.8);
      disc(c, x - r * 0.36, y + r * 0.34, r * 0.18, C.ink); disc(c, x + r * 0.36, y + r * 0.34, r * 0.18, C.ink);
    },
    suit(c, x, y, r) { I.emblem(c, 'titan', x, y, r * 0.55, OWN.titan.c); },
    envelope(c, x, y, r) {
      box(c, x - r * 0.62, y - r * 0.4, r * 1.24, r * 0.82, 1, C.paper, C.ink, 0.9);
      line(c, [x - r * 0.58, y - r * 0.36, x, y + r * 0.06, x + r * 0.58, y - r * 0.36], C.ink, 0.9);
    },
    cafe(c, x, y, r) { PT.glyphs.trade(c, 'cafe', x, y, r * 1.2); },
  };
  function motif(c, kind, x, y, r) { (MOTIF[kind] || MOTIF.shop)(c, x, y, r); }
  // A rope of paper flags across the second road with the news on three discs.
  function banner(c, L, kind, t) {
    const road = L.roads[1], y = road.y + 0.5, W = L.W, mid = y + Math.max(5, road.h * 0.5);
    line(c, [-4, y, W * 0.25, y + 3, W * 0.5, y + 1, W * 0.75, y + 3, W + 4, y], C.ink, 1.2);
    for (let x = 9; x < W; x += 17) {
      const sway = t ? Math.sin(t * 2 + x) * 0.8 : 0;
      poly(c, [x - 4, y + 2, x + 4, y + 2, x + sway, y + 9], x % 2 ? C.paper : C.sun, ink(0.4), 0.7);
    }
    const r = Math.max(8, Math.min(12, road.h * 0.72));
    for (const at of [0.25, 0.5, 0.75]) {
      disc(c, W * at + 0.8, mid + 1.8, r, ink(0.24));
      disc(c, W * at, mid, r, C.card, C.ink, 1.2);
      motif(c, kind, W * at, mid, r);
    }
    if (kind === 'cloud') storm(c, L, t);
  }
  function storm(c, L, t) {
    for (let i = 0; i < 3; i++) {
      const x = ((i * L.W * 0.37 + (t || 0) * (5 + i)) % (L.W + 60)) - 30, y = Math.max(5, L.roads[0].y - L.th - 8) + i % 2 * 3;
      c.save(); c.globalAlpha = 0.82;
      disc(c, x, y, 7, C.road); disc(c, x + 9, y - 3, 9, C.road); disc(c, x + 19, y + 1, 6, C.road);
      box(c, x - 7, y, 33, 7, 3.5, C.road);
      c.restore();
    }
  }
  PT.props = Object.freeze({ shop, banner, motif, kinds: Object.freeze(Object.keys(SHOP)) });
})(globalThis.PT || (globalThis.PT = {}));
