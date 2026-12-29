// PT.scenery: ground and roads, trees, lamps, the welcome sky, street bunting, your van, selection and road glow.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, I = PT.icons, TAU = P.TAU;
  const { box, disc, oval, line, poly, ink, lit, shade, tint, mix, clamp, vgrad } = P;

  function tree(c, x, y, r, t, seed) {
    const sway = t ? Math.sin(t * 0.9 + seed) * r * 0.07 : 0;
    oval(c, x + r * 0.5, y + r * 1.05, r * 1.05, r * 0.42, ink(0.2));
    box(c, x - r * 0.14, y + r * 0.3, r * 0.28, r * 0.8, 1, C.skin[2]);
    disc(c, x + sway * 0.3, y, r, mix(C.grass, C.leaf, 0.9), ink(0.35), 0.9);
    disc(c, x - r * 0.16 + sway, y - r * 0.18, r * 0.74, mix(C.grass, C.leaf, 0.45));
    disc(c, x - r * 0.34 + sway * 1.4, y - r * 0.36, r * 0.4, mix(C.grass, C.paper, 0.1));
  }
  function bush(c, x, y, r) {
    oval(c, x + r * 0.5, y + r * 0.8, r * 1.5, r * 0.55, ink(0.16));
    disc(c, x - r * 0.75, y + r * 0.15, r * 0.76, mix(C.grass, C.leaf, 0.75));
    disc(c, x + r * 0.75, y + r * 0.15, r * 0.7, mix(C.grass, C.leaf, 0.75));
    disc(c, x, y - r * 0.22, r, mix(C.grass, C.leaf, 0.42));
    disc(c, x - r * 0.3, y - r * 0.55, r * 0.36, mix(C.grass, C.paper, 0.15));
  }
  function lamp(c, x, y, h, t) {
    P.glow(c, x, y - h, 9, '255,224,138', 0.55 + (t ? Math.sin(t * 0.8 + x) * 0.06 : 0));
    line(c, [x + 1, y + 0.5, x + 6, y + 2.5], ink(0.2), 2);
    line(c, [x, y, x, y - h], C.ink, 1.7);
    box(c, x - 2.6, y - h - 3, 5.2, 5.6, 2, C.lamp, C.ink, 1.1);
    poly(c, [x - 3.8, y - h - 2.6, x, y - h - 5.8, x + 3.8, y - h - 2.6], C.ink);
  }
  // Grass from y = from down to the bottom of the host, with the four roads and the greenery round the edges.
  function ground(c, L, from, town) {
    const r = P.rng(11), W = L.W, H = L.H, start = from || 0, deep = H - start;
    box(c, -2, start - (from ? 0 : 2), W + 4, deep + 4, 0, tint(C.ground[town] || C.grass, 0.16));
    // tufts and daisies grow on grass, not on sand, stone or tarmac
    const grassy = !town || town === 'high' || town === 'student';
    const patches = Math.round(W * deep / 3200);
    for (let i = 0; i < patches; i++) {
      oval(c, r() * W, start + 8 + r() * deep, 12 + r() * 30, 5 + r() * 12,
        i % 2 ? 'rgba(63,127,82,0.08)' : 'rgba(255,248,236,0.11)');
    }
    for (let i = 0; grassy && i < patches * 3; i++) {
      const fx = r() * W, fy = start + 4 + r() * deep;
      line(c, [fx - 2, fy - 2.4, fx, fy, fx + 2, fy - 2.8], 'rgba(63,127,82,0.38)', 1);
      if (i % 11 === 0) disc(c, fx + 4, fy - 1, 1.3, i % 22 ? C.paper : C.sun);
    }
    L.roads.forEach((road, k) => roadStrip(c, L, road, k));
    verges(c, L, start, r);
  }
  function roadStrip(c, L, road, k) {
    const y = road.y, h = road.h, W = L.W;
    box(c, -4, y - 1.5, W + 8, h + 3, 0, C.pave);
    box(c, -4, y + 1.2, W + 8, h - 2.4, 0, vgrad(c, y, y + h, mix(C.road, C.ink, 0.2), mix(C.road, C.paper, 0.12)));
    if (h >= 8) for (let x = 8; x < W; x += 20) box(c, x, y + h / 2 - 0.7, 9, 1.5, 0.7, lit(0.75));
    const zx = L.x0 + (L.tw + L.gap) * [1, 3, 2, 1][k] - L.gap / 2;
    box(c, zx - 10, y + 1.2, 20, h - 2.4, 0, mix(C.road, C.paper, 0.1));
    // bars lie along the road, stacked: short upright ones read as a row of page dots
    for (let yy = y + 2.4; yy < y + h - 2.6; yy += 3) box(c, zx - 9, yy, 18, 1.5, 0.7, lit(0.6));
    line(c, [-4, y + h + 1.6, W + 4, y + h + 1.6], ink(0.12), 1);
  }
  // Wider than the shops: the spare width is pavement, planting and trees (GDD 15.18).
  function verges(c, L, start, r) {
    const side = L.x0, W = L.W, end = L.hqY;
    if (side <= 22) return;
    const size = clamp(side * 0.22, 7, 17), rows = Math.max(3, Math.round((end - L.top) / 74));
    for (const dir of [0, 1]) {
      for (let col = 0; col * size * 3.4 + size * 2 < side; col++) {
        for (let i = 0; i < rows; i++) {
          const x = col * size * 3.4 + size * 1.5 + r() * 5, y = L.top + (end - L.top) * (i + 0.3 + (col % 2) * 0.4) / rows;
          const at = dir ? W - x : x;
          if (onRoad(L, y - size, y + size * 1.3)) continue;
          if ((i + col) % 3 === 2) bush(c, at, y, size * 0.55);
          else tree(c, at, y, size * (0.82 + r() * 0.3), 0, i + col);
        }
      }
    }
    for (const t of [0.12, 0.5, 0.86]) {
      bush(c, side * 0.55, end + (L.H - end) * t, 5);
      bush(c, W - side * 0.55, end + (L.H - end) * t + 6, 4.5);
    }
  }
  const onRoad = (L, a, b) => L.roads.some(road => b > road.y - 2 && a < road.y + road.h + 2);
  // Lamps in the gaps between shops, static.
  function streetProps(c, L) {
    if (L.th < 60) return;
    for (const [row, col] of [[0, 1], [1, 2], [2, 0], [2, 2], [3, 1]]) {
      const b = L.tiles[row * 4 + col], road = L.roads[row];
      lamp(c, b.x + b.w + L.gap / 2, road.y + 2.5, clamp(b.h * 0.36, 18, 34), 0);
    }
  }
  // Dawn sky, sun, drifting clouds, two ranges of hills and a far roofline. horizon = y where the town starts.
  function sky(c, W, horizon, t) {
    const r = P.rng(5);
    box(c, -2, -2, W + 4, horizon + 2, 0, vgrad(c, 0, horizon, mix(C.sky, OWN.stackr.c, 0.12), C.dawn));
    P.glow(c, W * 0.09, horizon * 0.56, horizon * 0.62, '255,224,138', 0.95);
    disc(c, W * 0.09, horizon * 0.56, Math.min(20, horizon * 0.1), C.paper);
    for (let i = 0; i < 4; i++) {
      const cx = ((r() * W * 1.4 + (t || 0) * (3 + i)) % (W + 120)) - 60, cy = horizon * (0.12 + r() * 0.55), s = 9 + r() * 9;
      disc(c, cx, cy, s, lit(0.8)); disc(c, cx + s, cy + 3, s * 0.72, lit(0.8)); disc(c, cx - s, cy + 4, s * 0.62, lit(0.8));
      box(c, cx - s * 1.6, cy + 2, s * 3.2, s * 0.8, s * 0.4, lit(0.8));
    }
    const hill = (base, amp, col, phase) => {
      const p = [-4, horizon];
      for (let x = -4; x <= W + 12; x += 12) {
        p.push(x, Math.min(horizon, base + Math.sin(x / 58 + phase) * amp + Math.sin(x / 23 + phase * 2) * amp * 0.3));
      }
      p.push(W + 8, horizon); poly(c, p, col);
    };
    hill(horizon - 34, 11, mix(C.grass, C.sky, 0.58), 1.3);
    const houses = Math.round(W / 36);
    for (let i = 0; i < houses; i++) {
      const x = i * W / (houses - 1) - 8 + r() * 12, h = 10 + r() * 15, w = 14 + r() * 12, by = horizon - 14;
      box(c, x, by - h, w, h + 14, 1.5, mix(C.walls[i % 4], C.sky, 0.45));
      poly(c, [x - 2, by - h, x + w / 2, by - h - 7, x + w + 2, by - h], mix(C.roofs[i % 3], C.sky, 0.42));
      box(c, x + w * 0.2, by - h + 4, 3, 4, 0.5, C.lamp);
    }
    hill(horizon - 8, 8, mix(C.grass, C.sky, 0.22), 4.1);
    const trees = Math.round(W / 46);
    for (let i = 0; i < trees; i++) tree(c, i * W / (trees - 1) + r() * 18 - 9, horizon - 7 + r() * 5, 6 + r() * 4, t, i);
  }
  // A string of pennants across a street. prog 0..1 unrolls it; col = the holder's colour.
  function bunting(c, x0, x1, y, col, t, prog) {
    if (prog <= 0) return;
    const w = x1 - x0, n = Math.round(w / 13), sag = 5, pts = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 28 * Math.min(1, prog);
      pts.push(x0 + w * u, y + Math.abs(Math.sin(u * Math.PI * 4)) * sag);
    }
    line(c, pts, shade(col, 0.45), 1.1);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      if (u > prog) break;
      const px = x0 + w * u, py = y + Math.abs(Math.sin(u * Math.PI * 4)) * sag, fl = t ? Math.sin(t * 2.4 + i * 0.9) * 1.1 : 0;
      poly(c, [px - 3.6, py + 1.8, px + 5, py + 1.8, px + fl + 1.6, py + 10.5], ink(0.18));
      poly(c, [px - 4, py, px + 4, py, px + fl, py + 8], i % 2 ? tint(col, 0.55) : col, shade(col, 0.3), 0.7);
    }
  }
  function van(c, x, y, s, dir, owner, t) {
    const id = owner || 'you', col = OWN[id].c, bob = t ? Math.sin(t * 11) * 0.3 : 0;
    c.save(); c.translate(x, y); c.scale(dir * s, s);
    oval(c, 3, 1, 19, 3.6, ink(0.22));
    box(c, -15, -16 + bob, 21, 14, 3, col, ink(0.5), 1);
    box(c, 4, -13 + bob, 12, 11, 4, shade(col, 0.18), ink(0.5), 1);
    box(c, 8.5, -11 + bob, 5.5, 4.6, 1.5, C.glass);
    box(c, -14, -6.5 + bob, 29, 2.2, 0, C.sun);
    disc(c, -8, -1.6, 3.4, C.ink); disc(c, 9, -1.6, 3.4, C.ink); disc(c, -8, -1.6, 1.3, C.line); disc(c, 9, -1.6, 1.3, C.line);
    I.emblem(c, id, -5, -11 + bob, 3.3, C.paper, col);
    c.restore();
  }
  // The ring round the shop the panel is about.
  function selection(c, b, t) {
    const k = t ? Math.sin(t * TAU / 2.4) * 0.5 + 0.5 : 0.5, g = 3 + k * 1.6;
    box(c, b.x - g - 2.4, b.y - g - 2.4, b.w + g * 2 + 4.8, b.h + g * 2 + 4.8, 15, null, C.sun, 3.2);
    box(c, b.x - g, b.y - g, b.w + g * 2, b.h + g * 2, 13, lit(0.95));
  }
  // The tutorial ring: a soft breathing outline (scale 1 to 1.06), never flashing.
  function hint(c, b, t) {
    const k = t ? Math.sin(t * TAU / 1.2) * 0.5 + 0.5 : 0.6, gx = b.w * 0.03 * k + 3, gy = b.h * 0.03 * k + 3;
    box(c, b.x - gx, b.y - gy, b.w + gx * 2, b.h + gy * 2, 13, null, C.ink, 4.6);
    box(c, b.x - gx, b.y - gy, b.w + gx * 2, b.h + gy * 2, 13, null, C.sun, 2.6);
  }
  // a shop the recap is telling you about, ringed in its line's colour
  function spot(c, b, tone, t) {
    const k = t ? Math.sin(t * TAU / 1.2) * 0.5 + 0.5 : 0.6, g = 1.5 + k * 2.5;
    box(c, b.x - g, b.y - g, b.w + g * 2, b.h + g * 2, 13, null, C.paper, 6);
    const col = tone === 'bad' ? C.bad : tone === 'good' ? OWN.you.c : tone === 'muted' ? C.neutral : C.sun;
    box(c, b.x - g, b.y - g, b.w + g * 2, b.h + g * 2, 13, null, col, 3.4);
  }
  // A street named in the panel lights its road.
  function roadGlow(c, L, row, t) {
    const r = L.roads[row], k = t ? Math.sin(t * 3) * 0.5 + 0.5 : 0.5;
    box(c, -4, r.y - 1.5, L.W + 8, r.h + 3, 0, 'rgba(255,197,61,' + (0.5 + k * 0.16) + ')');
    line(c, [-4, r.y - 1.5, L.W + 4, r.y - 1.5], C.sun, 1.4);
    line(c, [-4, r.y + r.h + 1.5, L.W + 4, r.y + r.h + 1.5], C.sun, 1.4);
  }
  PT.scenery = Object.freeze({ tree, bush, lamp, ground, streetProps, sky, bunting, van, selection, hint, spot, roadGlow });
})(globalThis.PT || (globalThis.PT = {}));
