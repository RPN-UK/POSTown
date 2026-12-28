// PT.fx: the small pieces every moment is made of: coins, notes, confetti, rings, clouds, paper, sparkles.
// Ages and u values are passed in; nothing here keeps a clock. Nothing flashes.
(function (PT) {
  'use strict';
  const C = PT.pal.C, P = PT.prim, I = PT.icons, TAU = P.TAU;
  const { box, disc, oval, line, poly, card, ink, lit, shade, tint, clamp, easeInOut, easeOut } = P;

  function coin(c, x, y, r, spin) {
    const sx = Math.max(0.2, Math.abs(Math.cos(spin)));
    c.save(); c.translate(x, y); c.scale(sx, 1);
    disc(c, 1, 1.8, r, ink(0.22));
    disc(c, 0, 0, r, shade(C.gold, 0.3)); disc(c, 0, -0.6, r * 0.82, C.gold); disc(c, 0, -0.6, r * 0.44, tint(C.gold, 0.55));
    c.restore();
  }
  const arc = (a, b, k, mx, my) => ({ x: (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * mx + k * k * b.x,
    y: (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * my + k * k * b.y });
  // n coins on a lifted arc from a to b; age in ms. a may be a list of start points (coins leave from each in turn).
  function coinFlight(c, a, b, age, n) {
    for (let i = 0; i < n; i++) {
      const u = (age - i * 65) / 600;
      if (u <= 0 || u >= 1) continue;
      const from = Array.isArray(a) ? a[i % a.length] : a;
      const k = easeInOut(u), mx = from.x + (i - n / 2) * 15 + 34, my = Math.min(from.y, b.y + 120) - 60 - (i % 3) * 18;
      const p = arc(from, b, k, mx, my);
      coin(c, p.x, p.y, 6.6 - k * 1.4, age * 0.011 + i);
    }
  }
  function note(c, x, y, k, turn) {
    c.save(); c.translate(x, y); c.rotate(turn); c.scale(k, k);
    box(c, -9, -4, 20, 12, 2, ink(0.2));
    box(c, -10, -6, 20, 12, 2, tint(C.good, 0.55), shade(C.good, 0.15), 1);
    disc(c, 0, 0, 3.4, C.paper, shade(C.good, 0.15), 0.8);
    c.restore();
  }
  function noteFlight(c, a, b, age, n) {
    for (let i = 0; i < n; i++) {
      const u = (age - i * 80) / 700;
      if (u <= 0 || u >= 1) continue;
      const p = arc(a, b, easeInOut(u), a.x - 40 + i * 18, Math.min(a.y, b.y + 160) - 70 - (i % 2) * 30);
      note(c, p.x, p.y, 1.15 - u * 0.3, Math.sin(age * 0.008 + i) * 0.5);
    }
  }
  // Paper confetti burst. age in ms. Skipped with reduced motion.
  function confetti(c, x, y, age, seed, n, palette) {
    const s = age / 1000;
    if (s < 0 || s > 1.6) return;
    const r = P.rng(seed), cols = palette || [C.you, C.sun, C.paper, C.gold, C.bad];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.6, v = 60 + r() * 130;
      const px = x + Math.cos(a) * v * s, py = y + Math.sin(a) * v * s + 150 * s * s;
      c.save(); c.globalAlpha = clamp((1.6 - s) / 0.5, 0, 1); c.translate(px, py); c.rotate(r() * TAU + s * (r() * 10 - 5));
      box(c, -3, -1.8, 6, 3.6, 0.8, cols[i % cols.length]); c.restore();
    }
  }
  // Scraps that have already landed: the still end state of a win.
  function litter(c, w, h, seed, n) {
    const r = P.rng(seed), cols = [C.you, C.sun, C.paper, C.gold, C.bad];
    for (let i = 0; i < n; i++) {
      c.save(); c.translate(r() * w, r() * h); c.rotate(r() * TAU);
      box(c, -3, -1.6, 6, 3.2, 0.8, cols[i % cols.length], ink(0.18), 0.6); c.restore();
    }
  }
  function ring(c, x, y, r, col, width, alpha) {
    if (r <= 0 || alpha <= 0) return;
    c.save(); c.globalAlpha = clamp(alpha, 0, 1); disc(c, x, y, r, null, col, width); c.restore();
  }
  function frameRing(c, b, grow, col, width, alpha) {
    if (alpha <= 0) return;
    c.save(); c.globalAlpha = clamp(alpha, 0, 1);
    box(c, b.x - grow, b.y - grow, b.w + grow * 2, b.h + grow * 2, 12 + grow * 0.5, null, col, width);
    c.restore();
  }
  function sparkles(c, x, y, spread, u, seed, col) {
    if (u <= 0 || u >= 1) return;
    const r = P.rng(seed);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU, d = spread * (0.35 + r() * 0.65) * easeOut(u), s = (2.4 + r() * 2.6) * Math.sin(u * Math.PI);
      poly(c, P.starPoints(x + Math.cos(a) * d, y + Math.sin(a) * d - u * 8, s, 4, 0.34), col || C.sun, shade(C.gold, 0.35), 0.7);
    }
  }
  function puff(c, x, y, u, size) {
    if (u <= 0 || u >= 1) return;
    c.save(); c.globalAlpha = 1 - u;
    for (let i = -2; i <= 2; i++) {
      disc(c, x + i * size * 0.7 * (0.5 + u), y - Math.abs(i % 2) * size * 0.3 - u * 4, size * (0.35 + u * 0.4), C.paper, ink(0.2), 0.8);
    }
    c.restore();
  }
  function cloud(c, x, y, s, alpha) {
    if (alpha <= 0) return;
    c.save(); c.globalAlpha = alpha;
    const col = P.mix(C.neutral, C.road, 0.35);
    disc(c, x - s * 0.55, y + s * 0.1, s * 0.42, col); disc(c, x, y - s * 0.16, s * 0.56, col);
    disc(c, x + s * 0.58, y + s * 0.08, s * 0.4, col); box(c, x - s * 0.95, y + s * 0.08, s * 1.92, s * 0.44, s * 0.22, col);
    line(c, [x - s * 0.34, y + s * 0.02, x - s * 0.12, y - s * 0.04], C.ink, 1.2);
    line(c, [x + s * 0.34, y + s * 0.02, x + s * 0.12, y - s * 0.04], C.ink, 1.2);
    c.beginPath(); c.arc(x, y + s * 0.34, s * 0.16, Math.PI + 0.4, TAU - 0.4); c.strokeStyle = C.ink; c.lineWidth = 1.2; c.stroke();
    c.restore();
  }
  // Rays for the big account, turning slowly behind it.
  function burst(c, x, y, r, turn, alpha) {
    if (alpha <= 0) return;
    c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(turn);
    P.glow(c, 0, 0, r, '255,224,138', 0.95);
    for (let i = 0; i < 12; i++) {
      c.rotate(TAU / 12);
      poly(c, [0, 0, r * 1.15, -r * 0.09, r * 1.15, r * 0.09], i % 2 ? C.gold : C.sun);
    }
    c.restore();
  }
  // The rival's paper offer, whole until u, then torn in two.
  function offer(c, x, y, owner, u) {
    const gap = u * 14, turn = u * 1.1;
    for (const side of [-1, 1]) {
      c.save(); c.translate(x + side * gap, y + u * u * 18); c.rotate(side * turn * 0.7); c.globalAlpha = clamp(1.6 - u * 1.6, 0, 1);
      const p = side < 0 ? [-9, -11, 1, -11, -2, -5, 2, 0, -1, 6, 1, 11, -9, 11]
        : [1, -11, 9, -11, 9, 11, 1, 11, -1, 6, 2, 0, -2, -5];
      poly(c, p, C.paper, C.ink, 1);
      for (let i = 0; i < 3; i++) line(c, [side < 0 ? -6 : 3, -5 + i * 4.4, side < 0 ? -3 : 6, -5 + i * 4.4], C.muted, 1.1);
      if (side > 0) I.emblem(c, owner, 4.5, 7, 2.6, PT.pal.OWN[owner].c);
      c.restore();
    }
  }
  function cross(c, x, y, r, u) {
    if (u <= 0) return;
    const k = P.backOut(u);
    disc(c, x + 0.8, y + 2, r * k, ink(0.24)); disc(c, x, y, r * k, C.bad, C.paper, 1.8);
    const a = r * 0.42 * k;
    line(c, [x - a, y - a, x + a, y + a], C.paper, 2.4); line(c, [x + a, y - a, x - a, y + a], C.paper, 2.4);
  }
  function alarm(c, x, y, r) {
    disc(c, x + 0.6, y + 1.6, r, ink(0.24)); disc(c, x, y, r, C.bad, C.paper, 1.6);
    box(c, x - 1.1, y - r * 0.6, 2.2, r * 0.74, 1, C.paper); disc(c, x, y + r * 0.48, 1.3, C.paper);
  }
  function crown(c, x, y, s) {
    if (s <= 0) return;
    poly(c, [x - s, y + s * 0.55, x - s, y - s * 0.5, x - s * 0.45, y, x, y - s * 0.75, x + s * 0.45, y, x + s, y - s * 0.5,
      x + s, y + s * 0.55], C.gold, shade(C.gold, 0.55), 1);
    box(c, x - s, y + s * 0.6, s * 2, s * 0.28, 1, shade(C.gold, 0.2));
  }
  // Flowers from Titan (they were turned down).
  function bouquet(c, x, y, s) {
    const stem = shade(C.grass, 0.45);
    for (const [dx, dy] of [[-6, -8], [0, -12], [6, -8], [-3, -4], [4, -3]]) {
      line(c, [x, y + 7 * s, x + dx * s, y + dy * s], stem, 1.4);
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5;
        disc(c, x + dx * s + Math.cos(a) * 2.4 * s, y + dy * s + Math.sin(a) * 2.4 * s, 2.1 * s, dx % 2 ? C.bad : C.paper);
      }
      disc(c, x + dx * s, y + dy * s, 1.6 * s, C.sun);
    }
    poly(c, [x - 7 * s, y - 1 * s, x + 7 * s, y - 1 * s, x + 2 * s, y + 10 * s, x - 2 * s, y + 10 * s], C.paper, C.ink, 1);
    PT.icons.emblem(c, 'titan', x, y + 3.5 * s, 2.8 * s, PT.pal.OWN.titan.c);
  }
  function thinking(c, x, y, ms) {
    card(c, x - 17, y - 8, 34, 16, 8, C.card, 2);
    box(c, x - 17, y - 8, 34, 16, 8, null, ink(0.35), 0.9);
    disc(c, x - 6, y + 11, 2.4, C.card, ink(0.35), 0.8);
    const on = Math.floor(ms / 150) % 3;
    for (let i = 0; i < 3; i++) disc(c, x - 8 + i * 8, y - (i === on ? 2 : 0), 2.3, C.ink);
  }
  PT.fx = Object.freeze({
    coin, coinFlight, note, noteFlight, confetti, litter, ring, frameRing, sparkles, puff, cloud, burst, offer, cross, alarm,
    crown, bouquet, thinking,
  });
})(globalThis.PT || (globalThis.PT = {}));
