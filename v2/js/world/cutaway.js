// PT.cutaway: the window into the shop at the top of its panel: counter, keeper, the till in the owner's colour,
// a queue when the shop is busy and the feature you added (GDD 15.3). Readable down to a 48px strip.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, I = PT.icons, H = PT.people, G = PT.glyphs;
  const { box, disc, line, poly, card, ink, lit, shade, tint, vgrad, clamp } = P;

  function room(c, w, h, s) {
    const wall = C.walls[s.wall] || C.walls[0];
    box(c, 0, 0, w, h, 0, vgrad(c, 0, h, tint(wall, 0.45), wall));
    for (let i = 1; i < 9; i++) line(c, [i * w / 9, 0, i * w / 9, h], ink(0.05), 1);
  }
  function shelves(c, w, h) {
    const cols = [OWN.nimbus.c, C.roofs[1], C.sun, C.roofs[2]];
    for (let i = 0; i < 2; i++) {
      const y = h * (0.42 + i * 0.22);
      for (let j = 0; j < 4; j++) {
        const bh = h * (0.11 + ((i + j) % 3) * 0.025);
        card(c, w * 0.05 + j * w * 0.075, y - bh, w * 0.055, bh, 1.5, cols[(i * 2 + j) % 4], 0.6);
      }
      box(c, w * 0.035, y, w * 0.31, 2.6, 1, shade(C.walls[1], 0.3));
    }
  }
  function lamp(c, w, h) {
    P.glow(c, w * 0.83, h * 0.26, h * 0.42, '255,224,138', 0.9);
    line(c, [w * 0.83, 0, w * 0.83, h * 0.17], C.ink, 1);
    c.beginPath(); c.arc(w * 0.83, h * 0.26, h * 0.1, Math.PI, P.TAU); c.fillStyle = C.ink; c.fill();
    disc(c, w * 0.83, h * 0.27, h * 0.045, C.lamp);
  }
  // the trade, as a little framed sign on the wall
  function sign(c, w, h, s) {
    const r = clamp(h * 0.15, 6, 14), x = w * 0.405, y = h * 0.3;
    card(c, x - r, y - r, r * 2, r * 2, r * 0.45, C.card, 1);
    G.trade(c, s.hero ? 'hotel' : s.trade, x, y, r * 1.35);
  }
  function till(c, w, h, owner) {
    const tx = w * 0.69, tw = w * 0.24, th = Math.min(h * 0.3, tw * 0.8), top = h * 0.68 - th;
    if (owner === 'none') {
      box(c, tx + tw * 0.1, h * 0.56, tw * 0.8, h * 0.16, 2, C.neutral, ink(0.6), 0.9);
      for (let i = 0; i < 6; i++) disc(c, tx + tw * (0.24 + (i % 3) * 0.2), h * (0.61 + Math.floor(i / 3) * 0.05), 1.2, C.ink);
      line(c, [tx + tw * 0.5, h * 0.56, tx + tw * 0.62, h * 0.42, tx + tw * 0.3, h * 0.36], C.paper, 3.4);
      return;
    }
    const col = OWN[owner].c;
    box(c, tx + tw * 0.45, h * 0.72 - h * 0.08, tw * 0.1, h * 0.09, 0, C.ink);
    card(c, tx, top, tw, th, 3, C.ink, 1.4);
    box(c, tx + 2, top + 2, tw - 4, th - 4, 1.5, col);
    I.emblem(c, owner, tx + tw / 2, top + th / 2, th * 0.3, C.paper, col);
  }
  function counter(c, w, h) {
    card(c, -4, h * 0.72, w + 8, h * 0.34, 3, tint(C.walls[1], 0.1), 1.6);
    box(c, -4, h * 0.72, w + 8, Math.max(2.4, h * 0.035), 1, shade(C.walls[1], 0.3));
  }
  const FEATURE = {
    offline(c, w, h) {
      const s = clamp(h * 0.13, 5, 13), x = w * 0.6, y = h * 0.72 - s * 0.9;
      box(c, x - s, y - s * 0.7, s * 1.8, s * 1.6, 2, C.you, ink(0.5), 0.9);
      box(c, x - s * 0.5, y - s * 0.98, s * 0.4, s * 0.3, 0.5, C.ink); box(c, x + s * 0.1, y - s * 0.98, s * 0.4, s * 0.3, 0.5, C.ink);
      poly(c, [x + s * 0.15, y - s * 0.55, x - s * 0.45, y + s * 0.2, x - s * 0.05, y + s * 0.2, x - s * 0.22, y + s * 0.72,
        x + s * 0.42, y - s * 0.1, x + s * 0.02, y - s * 0.1], C.sun);
      line(c, [x + s * 0.8, y + s * 0.5, x + s * 1.3, y + s * 0.85, w * 0.71, h * 0.71], C.ink, 1.2);
    },
    stock(c, w, h) {
      const bw = w * 0.17, bh = h * 0.24, x = w * 0.09, y = h * 0.2;
      card(c, x, y, bw, bh, 3, C.ink, 1.4); box(c, x + 2, y + 2, bw - 4, bh - 4, 1.5, C.card);
      for (let i = 0; i < 3; i++) {
        const k = [0.75, 0.4, 0.9][i];
        box(c, x + bw * (0.16 + i * 0.26), y + 3 + (bh - 6) * (1 - k), bw * 0.17, (bh - 6) * k, 1, i === 1 ? C.sun : C.you);
      }
    },
    bookings(c, w, h) {
      const s = clamp(h * 0.34, 14, 34), x = w * 0.6 - s / 2, y = h * 0.14;
      card(c, x, y, s, s, 3, C.card, 1.4); box(c, x, y, s, s * 0.26, 3, C.bad);
      for (let i = 0; i < 9; i++) {
        const on = i === 1 || i === 3 || i === 4 || i === 8;
        box(c, x + s * (0.13 + (i % 3) * 0.27), y + s * (0.36 + Math.floor(i / 3) * 0.2), s * 0.18, s * 0.13, 0.5, on ? C.you : C.line);
      }
    },
    tap(c, w, h) {
      const s = clamp(h * 0.12, 5, 12), x = w * 0.62, y = h * 0.72 - s;
      P.glow(c, x, y - s * 0.4, s * 2.4, '255,197,61', 0.85);
      box(c, x - s * 0.75, y - s * 1.1, s * 1.5, s * 2, 3, C.ink);
      box(c, x - s * 0.55, y - s * 0.9, s * 1.1, s * 0.95, 1.5, C.lamp);
      I.featureIcon(c, 'tap', x + 1, y - s * 0.42, s * 0.55, C.ink);
    },
  };
  function queue(c, w, h) {
    const s = clamp(h / 46, 0.9, 2.6);
    H.person(c, w * 0.23, h * 1.04, s, H.shopper(4), 0);
    H.person(c, w * 0.09, h * 1.1, s, H.shopper(1), 0);
  }
  function scallops(c, w, h, owner) {
    const col = owner === 'none' ? OWN.none.c : OWN[owner].c, n = Math.max(5, Math.round(w / 22)), vw = w / n;
    for (let i = 0; i < n; i++) {
      const colour = i % 2 ? C.paper : col;
      box(c, i * vw, 0, vw + 0.5, h * 0.085, 0, colour); disc(c, i * vw + vw / 2, h * 0.085, vw / 2, colour);
    }
  }
  function shutters(c, w, h, drop) {
    // all the way down, it meets the counter at 0.72
    const sh = h * clamp(drop, 0, 1) * 0.73;
    box(c, 0, 0, w, sh, 0, C.neutral);
    for (let i = 4; i < sh - 2; i += 5) line(c, [0, i, w, i], shade(C.neutral, 0.3), 1.2);
    box(c, 0, sh - 3, w, 4, 1, C.muted); box(c, w / 2 - 6, sh - 2, 12, 2.4, 1, C.paper);
  }
  // shop = ShopView; w, h in CSS pixels. t = seconds for a small breathing motion, 0 for still.
  function draw(c, w, h, shop, t) {
    const owner = shop.owner || 'none';
    room(c, w, h, shop);
    if (w > 84) shelves(c, w, h);
    lamp(c, w, h);
    sign(c, w, h, shop);
    if (shop.added === 'stock') FEATURE.stock(c, w, h);
    const glad = shop.glad || (owner !== 'none' && shop.hearts >= 2), bob = t ? Math.sin(t * 1.6) * 0.5 : 0;
    // in a low window the keeper stands taller, so the whole face shows over the counter
    const head = h < 72 ? 0.36 : 0.45;
    H.keeper(c, w * 0.51, h * head + bob, Math.min(h * 0.17, w * 0.13), H.lookOf(shop.id || shop.i), glad ? 1 : -1);
    counter(c, w, h);
    till(c, w, h, owner);
    if (FEATURE[shop.added] && shop.added !== 'stock') FEATURE[shop.added](c, w, h);
    if (shop.busy) queue(c, w, h);
    else { disc(c, w * 0.14, h * 0.70, h * 0.055, OWN.nimbus.c); disc(c, w * 0.22, h * 0.705, h * 0.05, C.sun); }
    scallops(c, w, h, owner);
    if (shop.shutter === 1) shutters(c, w, h, 1);
    if (shop.prop === 'dark') box(c, 0, 0, w, h, 0, ink(0.5));
    box(c, 0, 0, w, 1.5, 0, lit(0.3));
  }
  // Sizes the canvas from its CSS box and paints it. A canvas not laid out yet gets a 148 x 92 default.
  function paint(canvas, shop) {
    const w = canvas.clientWidth || 148, h = canvas.clientHeight || 92;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(c, w, h, shop, 0);
  }
  PT.cutaway = Object.freeze({ draw, paint });
})(globalThis.PT || (globalThis.PT = {}));
