// PT.buildings: the shop tile's geometry, roofs, wall textures, upper windows and the awning outline.
// Three layouts by tile height (ART.md 5): a short tile drops detail, a tall tile gains a storey. Nothing is stretched.
(function (PT) {
  'use strict';
  const C = PT.pal.C, P = PT.prim;
  const { box, disc, line, poly, card, ink, lit, shade, tint, mix } = P;

  const LAYOUTS = {
    compact: { roof: 0.07, wall: 0.27, sign: 0.27, awn: 0.50, ah: 0.10, front: 0.62, base: 0.90 },
    regular: { roof: 0.07, wall: 0.32, sign: 0.325, awn: 0.515, ah: 0.095, front: 0.63, base: 0.885 },
    tall: { roof: 0.065, wall: 0.25, sign: 0.46, awn: 0.585, ah: 0.085, front: 0.685, base: 0.885 },
  };
  function geo(b) {
    const compact = b.h < 66, tall = b.h >= 96;
    const f = LAYOUTS[compact ? 'compact' : tall ? 'tall' : 'regular'];
    const Y = k => b.y + b.h * k;
    return {
      b, compact, tall, bx: b.x + b.w * 0.07, bw: b.w * 0.80, sd: b.w * 0.07,
      roofY: Y(f.roof), wallY: Y(f.wall), signY: Y(f.sign), signH: b.h * (f.awn - f.sign) - 1.5,
      awnY: Y(f.awn), awnH: b.h * f.ah, frontY: Y(f.front), baseY: Y(f.base), upperY: Y(0.275),
    };
  }

  const ROOFS = {
    flat(c, g, col, k) {
      const { x, w, y, h, sd, mid, light, dark, edge } = k;
      poly(c, [x + w - 1, y + h * 0.22, x + w + sd - 1, y + h * 0.42, x + w + sd - 1, g.wallY + sd * 0.6, x + w - 1,
        g.wallY + 1], dark);
      box(c, x, y + h * 0.2, w, h * 0.8, 3, light, edge, 1);
      box(c, x + 3, y + h * 0.2 + 2.5, w - 6, h * 0.8 - 6, 2, mid);
      line(c, [x + 4, y + h * 0.2 + 3.5, x + w - 4, y + h * 0.2 + 3.5], shade(col, 0.25), 2);
      box(c, x + w * 0.12, y + h * 0.42, w * 0.24, h * 0.34, 1.5, C.glass, edge, 0.8);
      line(c, [x + w * 0.24, y + h * 0.45, x + w * 0.24, y + h * 0.73], C.paper, 1);
      if (g.compact) return;
      card(c, x + w * 0.62, y + h * 0.3, w * 0.22, h * 0.38, 2, C.line, 1.6);
      disc(c, x + w * 0.73, y + h * 0.49, Math.min(w * 0.07, h * 0.13), C.road);
    },
    mansard(c, g, col, k) {
      const { x, w, y, h, sd, light, dark, edge } = k;
      poly(c, [x + w - 6, y + 1, x + w + sd - 1, y + h * 0.4, x + w + sd - 1, g.wallY + sd * 0.6, x + w - 1, g.wallY + 1], dark);
      poly(c, [x + 6, y + 1, x + w - 6, y + 1, x + w + 0.5, y + h, x - 0.5, y + h], col, edge, 1);
      poly(c, [x + 6, y + 1, x + w - 6, y + 1, x + w - 4, y + h * 0.2, x + 4, y + h * 0.2], light);
      for (let i = 0; i < 2; i++) {
        const t = x + w * (0.2 + i * 0.4);
        poly(c, [t - 1.5, y + h * 0.5, t + w * 0.1, y + h * 0.2, t + w * 0.2 + 1.5, y + h * 0.5], C.paper, edge, 0.8);
        box(c, t + 0.5, y + h * 0.48, w * 0.2 - 1, h * 0.38, 1, C.paper, edge, 0.8);
        box(c, t + 2.2, y + h * 0.54, w * 0.2 - 4.4, h * 0.27, 1, i ? C.glass : C.lamp);
      }
    },
    saw(c, g, col, k) {
      const { x, w, y, h, sd, mid, light, dark, edge } = k;
      for (let i = 0; i < 3; i++) {
        const t = x + i * w / 3;
        poly(c, [t, y + h, t, y + h * 0.16, t + w / 3, y + h * 0.66, t + w / 3, y + h], i % 2 ? mid : col, edge, 1);
        poly(c, [t + 1.5, y + h * 0.3, t + 1.5, y + h * 0.82, t + 5, y + h * 0.84, t + 5, y + h * 0.42], C.glass);
        line(c, [t, y + h * 0.16, t + w / 3, y + h * 0.66], light, 1.8);
      }
      poly(c, [x + w, y + h * 0.66, x + w + sd - 1, y + h * 0.8, x + w + sd - 1, g.wallY + sd * 0.6, x + w, g.wallY + 1], dark);
    },
    gable(c, g, col, k) { pitched(c, g, col, k, false); },
    hip(c, g, col, k) { pitched(c, g, col, k, true); },
  };
  function pitched(c, g, col, k, hip) {
    const { x, w, y, h, sd, light, dark, edge } = k;
    const inset = w * (hip ? 0.2 : 0.07), top = y + h * 0.05;
    poly(c, [x + w - inset, top, x + w + sd, y + h * 0.5, x + w + sd - 1, g.wallY + sd * 0.6, x + w - 1, g.wallY + 1], dark);
    if (!hip && !g.compact) {
      box(c, x + w * 0.70, y - h * 0.08, w * 0.12, h * 0.45, 1, shade(C.roofs[0], 0.12), edge, 0.8);
      box(c, x + w * 0.69 - 1, y - h * 0.14, w * 0.14 + 2, h * 0.11, 1, shade(C.roofs[0], 0.4));
    }
    poly(c, [x + inset, top, x + w - inset, top, x + w + 1, y + h, x - 1, y + h], P.vgrad(c, y, y + h, light, col), edge, 1);
    const rows = g.compact ? 3 : g.tall ? 5 : 4;
    for (let i = 1; i < rows; i++) {
      const ry = top + (y + h - top) * i / rows, dx = inset * (1 - i / rows);
      line(c, [x + dx + 1, ry, x + w - dx - 1, ry], ink(0.14), 1);
    }
    line(c, [x + inset + 1, top + 1, x + w - inset - 1, top + 1], lit(0.75), 1.6);
    if (hip) {
      line(c, [x + inset, top, x, y + h], lit(0.55), 1.2); line(c, [x + w - inset, top, x + w, y + h], ink(0.2), 1.2);
    }
  }
  function roof(c, style, g, col) {
    const k = { x: g.bx - 2, w: g.bw + 4, y: g.roofY, h: g.wallY - g.roofY + 1.5, sd: g.sd,
      light: tint(col, 0.20), mid: tint(col, 0.07), dark: shade(col, 0.2), edge: ink(0.48) };
    (ROOFS[style] || ROOFS.gable)(c, g, col, k);
  }
  function wallTexture(c, style, x, y, w, h) {
    const k = ink(0.13);
    if (style === 'brick') {
      const rows = Math.floor(h / 4.2);
      for (let j = 1; j <= rows; j++) {
        line(c, [x + 1, y + j * 4.2, x + w - 1, y + j * 4.2], k, 0.7);
        for (let i = (j % 2) * 4 + 4; i < w - 2; i += 8) line(c, [x + i, y + (j - 1) * 4.2, x + i, y + j * 4.2], k, 0.7);
      }
    } else if (style === 'stone') {
      const rows = Math.floor(h / 7);
      for (let j = 1; j <= rows; j++) {
        line(c, [x + 1, y + j * 7, x + w - 1, y + j * 7], ink(0.15), 0.8);
        for (let i = (j % 2) * 7 + 7; i < w - 3; i += 14) line(c, [x + i, y + (j - 1) * 7, x + i, y + j * 7], ink(0.15), 0.8);
      }
    } else if (style === 'panel') {
      for (let i = 6; i < w - 3; i += 6.5) line(c, [x + i, y + 2, x + i, y + h - 1], ink(0.09), 1);
    }
  }
  function upperWindow(c, x, y, w, h, on, brick) {
    if (h < 6) return;
    box(c, x - 1.5, y - 1.5, w + 3, h + 3, 2.5, C.paper, ink(0.4), 0.8);
    box(c, x, y, w, h, 1.5, on ? P.vgrad(c, y, y + h, C.lamp, C.sun) : P.vgrad(c, y, y + h, C.glass, mix(C.glass, C.road, 0.45)));
    line(c, [x + w / 2, y, x + w / 2, y + h], C.paper, 1);
    poly(c, [x + 1, y + 1, x + w * 0.38, y + 1, x + 1, y + h * 0.7], lit(0.4));
    box(c, x - 2.5, y + h + 1, w + 5, 2.2, 1, shade(C.line, 0.1));
    if (!brick) return;
    box(c, x - 1, y + h + 2.6, w + 2, 2.6, 1, C.roofs[0]);
    for (let i = 0; i < 4; i++) disc(c, x + 1 + i * w / 3.4, y + h + 2.4, 1.6, i % 2 ? C.sun : C.bad);
  }
  function star(c, x, y, r) { poly(c, P.starPoints(x, y, r, 5, 0.46), C.gold, shade(C.gold, 0.55), 0.8); }
  function awningPath(c, x, y, w, h, n, sway, drop) {
    const s = w / n;
    c.moveTo(x + 3, y); c.lineTo(x + w - 3, y); c.lineTo(x + w, y + h);
    for (let i = n - 1; i >= 0; i--) c.quadraticCurveTo(x + s * (i + 0.5) + sway, y + h + drop, x + s * i, y + h);
    c.closePath();
  }
  PT.buildings = Object.freeze({ geo, roof, wallTexture, upperWindow, star, awningPath });
})(globalThis.PT || (globalThis.PT = {}));
