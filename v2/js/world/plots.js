// PT.plots: the parts of the town that change hands for good: an empty plot, a shop about to shut, and your
// billboard in the park, which grows with your brand (GDD 24). No words are drawn here: labels are DOM.
(function (PT) {
  'use strict';
  const C = PT.pal.C, P = PT.prim, I = PT.icons, B = PT.buildings, S = PT.scenery;
  const { box, disc, line, poly, card, ink, lit, shade, tint, mix, clamp, vgrad, starPoints } = P;

  // boarded up and waiting: faded walls, planks over the window and door, weeds, and a board on a post
  function vacant(c, b, s) {
    const g = B.geo(b), x = g.bx, w = g.bw, top = g.wallY, h = g.baseY - top;
    const wall = mix(tint(C.walls[s.wall] || C.walls[0], 0.2), C.neutral, 0.66);
    poly(c, [x + w - 1, top, x + w + g.sd, top + g.sd * 0.6, x + w + g.sd, g.baseY - g.sd * 0.5, x + w - 1, g.baseY],
      shade(wall, 0.3), ink(0.4), 1);
    box(c, x, top, w, h, 1.5, vgrad(c, top, g.baseY, tint(wall, 0.1), shade(wall, 0.08)), ink(0.4), 1);
    B.roof(c, s.roof, g, mix(C.roofs[s.roofC] || C.roofs[0], C.neutral, 0.68));
    const wy = g.frontY, wh = Math.max(4, g.baseY - 3 - wy);
    const planks = (px, pw) => {
      box(c, px, wy, pw, wh, 1.5, shade(C.neutral, 0.5), ink(0.5), 0.9);
      for (let i = 0; i < 3; i++) {
        const y = wy + wh * (0.18 + i * 0.3);
        line(c, [px + 1, y + (i % 2 ? 2 : -1), px + pw - 1, y + (i % 2 ? -1 : 2)], mix(C.roofs[0], C.neutral, 0.55),
          clamp(wh * 0.14, 2, 4.5));
      }
    };
    planks(x + w * 0.08, w * 0.54);
    planks(x + w * 0.7, w * 0.22);
    for (let i = 0; i < 7; i++) {
      const at = x + 3 + i * (w - 6) / 6;
      line(c, [at, g.baseY + 1.5, at - 2 + (i % 3) * 2, g.baseY - 3 - (i % 2) * 2.5], C.leaf, 1.1);
    }
    // the board: a red band over two ruled lines, as an agent would leave it
    const bw = clamp(w * 0.34, 18, 34), bh = clamp(h * 0.34, 13, 24), bx = x + w * 0.35 - bw / 2;
    const by = g.frontY - bh * 0.62;
    card(c, bx, by, bw, bh, 2.5, C.paper, 2);
    box(c, bx, by, bw, bh * 0.36, 2.5, C.bad);
    box(c, bx, by, bw, bh, 2.5, null, ink(0.5), 0.9);
    line(c, [bx + bw * 0.16, by + bh * 0.6, bx + bw * 0.84, by + bh * 0.6], C.ink, 1.4);
    line(c, [bx + bw * 0.16, by + bh * 0.8, bx + bw * 0.62, by + bh * 0.8], C.muted, 1.1);
  }

  // about to shut: an hourglass over the roof, between your flag and the badge
  function struggling(c, b, t) {
    const r = clamp(b.h * 0.12, 7.5, 11), x = b.x + b.w * 0.48;
    const y = b.y + r + 1.5 + (t ? Math.sin(t * 3) * 1.2 : 0);
    const u = t ? (t % 1.8) / 1.8 : 0.3;
    disc(c, x, y, r + u * 6, null, 'rgba(185,50,39,' + (0.7 * (1 - u)).toFixed(3) + ')', 2);
    disc(c, x + 0.5, y + 1.5, r, ink(0.22));
    disc(c, x, y, r, C.sun, C.ink, 1.3);
    const w = r * 0.48, h = r * 0.62;
    poly(c, [x - w, y - h, x + w, y - h, x, y], C.paper, C.ink, 1.1);
    poly(c, [x, y, x + w, y + h, x - w, y + h], C.bad, C.ink, 1.1);
  }

  // where the billboard stands: the middle of the park, taller and wider with every star
  function billboardRect(park, stars) {
    const k = clamp(stars | 0, 0, 5);
    const w = clamp(park.w * (0.44 + k * 0.07), 34, park.w - 6), h = clamp(park.h * (0.44 + k * 0.045), 17, park.h);
    return { x: park.x + (park.w - w) / 2, y: park.y + park.h * 0.84 - h, w, h };
  }
  function billboard(c, park, stars, t) {
    if (park.w < 40) return;
    const k = clamp(stars | 0, 0, 5), r = billboardRect(park, k), foot = park.y + park.h * 0.97;
    for (const at of [0.2, 0.8]) line(c, [r.x + r.w * at, r.y + r.h - 2, r.x + r.w * at, foot], shade(C.neutral, 0.45), 2.6);
    card(c, r.x, r.y, r.w, r.h, 4, k ? C.you : shade(C.neutral, 0.1), 2.4);
    box(c, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 3, C.paper, ink(0.35), 0.8);
    const head = r.h * 0.48;
    box(c, r.x + 2, r.y + 2, r.w - 4, head, 3, k ? C.you : C.neutral);
    I.emblem(c, 'you', r.x + r.w / 2, r.y + 2 + head / 2, head * 0.3, C.paper);
    // five stars, lit from the left
    const size = clamp(Math.min((r.w - 6) / 10.5, r.h * 0.19), 2.2, 6), cy = r.y + head + (r.h - head) / 2;
    for (let i = 0; i < 5; i++) {
      const cx = r.x + r.w / 2 + (i - 2) * size * 2.05;
      poly(c, starPoints(cx, cy, size, 5, 0.46), i < k ? C.gold : C.line, shade(i < k ? C.gold : C.line, 0.5), 0.7);
    }
    // a name everybody knows is lit up
    if (k >= 4) {
      for (let i = 0; i < 6; i++) {
        const lx = r.x + 5 + i * (r.w - 10) / 5, on = !t || (Math.floor(t * 3) + i) % 2 === 0;
        disc(c, lx, r.y, 2, on ? C.lamp : C.sun, ink(0.5), 0.6);
      }
    }
    if (k >= 5) S.bush(c, r.x - 2, foot - 3, 4);
  }

  // one coin for each money tool this customer pays for, stacked at the foot of the shop
  function coins(c, b, n) {
    const r = clamp(b.h * 0.07, 3.6, 6), y = b.y + b.h - r - 1.5;
    for (let i = 0; i < n; i++) {
      const x = b.x + b.w - r - 2.5 - i * r * 1.5;
      disc(c, x, y, r, C.gold, C.ink, 1.1);
      disc(c, x, y, r * 0.45, null, shade(C.gold, 0.45), 1);
    }
  }

  // two boards crossed over a red disc: a boss is at this door. It beats like a heart while it waits
  function fight(c, b, t) {
    const r = clamp(b.h * 0.17, 7, 13) * (t ? 1 + Math.sin(t * 5) * 0.08 : 1), x = b.x + b.w * 0.5, y = b.y + r * 0.5;
    disc(c, x + 0.6, y + 1.8, r, ink(0.22));
    disc(c, x, y, r, C.bad, C.paper, 1.8);
    const a = r * 0.5;
    line(c, [x - a, y - a, x + a, y + a], C.paper, r * 0.22);
    line(c, [x + a, y - a, x - a, y + a], C.paper, r * 0.22);
    line(c, [x - a, y + a * 0.35, x - a * 0.35, y + a], C.paper, r * 0.18);
    line(c, [x + a, y + a * 0.35, x + a * 0.35, y + a], C.paper, r * 0.18);
  }

  // the DOM words over the town: an empty plot says so, and a newcomer's first week is marked
  function words(scene, L, z) {
    // what you spend each week, under your billboard
    const b = scene.brand, spend = b && b.spend && L.park.w >= 40
      ? [{ key: 'spend', cls: 'tagname', text: b.spend, x: (L.park.x + L.park.w * 0.5) * z, y: (L.park.y + L.park.h * 0.92) * z,
        scale: 1 }] : [];
    return spend.concat(scene.shops.filter(shop => shop.vacant || shop.fresh).map(shop => {
      const b = L.tiles[shop.i];
      return { key: 'plot' + shop.i, cls: 'tagname', text: shop.vacant ? scene.text.toLet : scene.text.fresh,
        x: (b.x + b.w * 0.5) * z, y: (b.y + b.h * 0.9) * z, scale: 1 };
    }));
  }

  PT.plots = Object.freeze({ vacant, struggling, billboardRect, billboard, coins, fight, words });
})(globalThis.PT || (globalThis.PT = {}));
