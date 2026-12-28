// PT.prim: colour mixing, easing and paper-cut shapes. Every painter in js/world builds on these.
// Lifted from docs/design/art-final.html. No canvas text, no shadow blur, no filters.
(function (PT) {
  'use strict';
  const C = PT.pal.C, TAU = Math.PI * 2;
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mixed = new Map();
  function mix(a, b, t) {
    const key = a + b + t;
    let out = mixed.get(key);
    if (out) return out;
    const x = rgb(a), y = rgb(b);
    let n = 1 << 24;
    for (let i = 0; i < 3; i++) n += Math.round(x[i] + (y[i] - x[i]) * t) << (16 - 8 * i);
    out = '#' + n.toString(16).slice(1);
    if (mixed.size < 600) mixed.set(key, out);
    return out;
  }
  const tint = (c, t) => mix(c, C.paper, t);
  const shade = (c, t) => mix(c, C.ink, t);
  const ink = a => 'rgba(36,32,46,' + a + ')';
  const lit = a => 'rgba(255,253,247,' + a + ')';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const easeInOut = u => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
  const backOut = u => { const k = clamp(u, 0, 1) - 1; return 1 + k * k * (2.7 * k + 1.7); };
  const span = (ms, from, to) => clamp((ms - from) / (to - from), 0, 1);
  function rng(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function path(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function paint(c, fill, stroke, sw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw || 1; c.lineJoin = 'round'; c.stroke(); }
  }
  function box(c, x, y, w, h, r, fill, stroke, sw) { c.beginPath(); path(c, x, y, w, h, r); paint(c, fill, stroke, sw); }
  function disc(c, x, y, r, fill, stroke, sw) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); paint(c, fill, stroke, sw); }
  function oval(c, x, y, rx, ry, fill) {
    c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU); paint(c, fill);
  }
  function poly(c, p, fill, stroke, sw) {
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath(); paint(c, fill, stroke, sw);
  }
  function line(c, p, col, w) {
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.strokeStyle = col; c.lineWidth = w || 1; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function starPoints(x, y, r, n, inner) {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? r * inner : r;
      p.push(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    return p;
  }
  function vgrad(c, y0, y1, top, bottom) {
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bottom); return g;
  }
  function glow(c, x, y, r, rgbText, a) {
    if (r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgbText + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgbText + ',0)');
    disc(c, x, y, r, g);
  }
  // A cut-paper card: two-step soft shadow without shadowBlur, flat fill, lit top edge.
  function card(c, x, y, w, h, r, fill, lift) {
    if (lift) {
      box(c, x + lift * 0.4, y + lift * 1.3, w, h, r, ink(0.09));
      box(c, x + lift * 0.2, y + lift * 0.7, w, h, r, ink(0.12));
    }
    box(c, x, y, w, h, r, fill);
    if (w > 16 && h > 9) line(c, [x + r * 0.7, y + 0.9, x + w - r * 0.7, y + 0.9], lit(0.55), 1.1);
  }
  PT.prim = Object.freeze({
    TAU, mix, tint, shade, ink, lit, clamp, easeOut, easeInOut, backOut, span, rng, path, paint, box, disc, oval, poly, line,
    starPoints, vgrad, glow, card,
  });
})(globalThis.PT || (globalThis.PT = {}));
