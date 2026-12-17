// ===== Art, second edition: depth, texture, shadows and roofs you lift with a click =====
// Loaded before main.js. Replaces the drawing functions in art.js, then adds a few things to the scene.
const a2P = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const a2Poly = (g, pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const a2C = (w, h) => cv(w, h);
const a2Of = a => a[(Math.random() * a.length) | 0];
const A2_LOOK = { hq: { brick: '#c4875e', roof: '#59627a' }, eng: { brick: '#b0604a', roof: '#4d5668' }, sales: { brick: '#cbab80', roof: '#96473a' } };

function a2Brick(g, x, y, w, h, base) {
  a2P(g, x, y, w, h, base);
  for (let j = 0, r = 0; j < h; j += 5, r++) { a2P(g, x, y + j + 4, w, 1, shade(base, -.18));
    for (let i = -(r % 2) * 5; i < w; i += 10) { const a = Math.max(0, i), bw = Math.min(9, i + 9 - a, w - a); if (bw <= 0) continue; const k = hash(x + i + 3, y + j + 5); if (k > .7) a2P(g, x + a, y + j, bw, Math.min(4, h - j), shade(base, k > .86 ? .1 : -.09)); if (i >= 0) a2P(g, x + i, y + j, 1, Math.min(4, h - j), shade(base, -.16)); } }
}
function a2Shingles(g, pts, base) {
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); a2P(g, x0, y0, x1 - x0, y1 - y0, base);
  for (let y = y0, r = 0; y < y1; y += 6, r++) { a2P(g, x0, y + 5, x1 - x0, 1, shade(base, -.3)); for (let x = x0 - (r % 2) * 5; x < x1; x += 10) { const k = hash(x | 0, y | 0); a2P(g, x, y, 9, 5, shade(base, k < .25 ? -.1 : k > .8 ? .12 : 0)); a2P(g, x, y, 9, 1, shade(base, .14)); a2P(g, x + 9, y, 1, 5, shade(base, -.25)); } }
  const lg = g.createLinearGradient(0, y0, 0, y1); lg.addColorStop(0, 'rgba(255,255,255,.14)'); lg.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore();
}
function a2Window(g, x, y, w, h, box) {
  a2P(g, x - 2, y - 2, w + 4, h + 3, '#4f4038'); a2P(g, x - 1, y - 1, w + 2, h + 1, '#f4efe2'); a2P(g, x, y, w, h - 1, '#6f9cbc'); a2P(g, x, y, w, h * .45, '#9cc4dc');
  a2Poly(g, [[x + 2, y], [x + 8, y], [x + 1, y + h - 2], [x, y + h - 4]], 'rgba(255,255,255,.35)'); for (let i = 1; i < 3; i++) a2P(g, x + i * w / 3, y, 1, h - 1, '#f4efe2'); a2P(g, x, y + h * .5, w, 1, '#f4efe2');
  a2P(g, x - 3, y + h, w + 6, 2, '#ded5c2');
  if (box) for (let i = 0; i < w; i += 3) { a2P(g, x + i, y + h - 2 - (i % 2), 3, 3, '#4f8a38'); if (i % 2 === 0) a2P(g, x + i, y + h - 3, 2, 2, ['#ff6a7a', '#ffd24a', '#ffffff', '#c98aff'][(i >> 1) % 4]); }
}

// ---------- buildings: the roof and upper storey lift together ----------
buildRoofHip = function (b) {
  const W = b.w * 32, H = (b.h - 1) * 32, { c, g } = a2C(W, H), L = A2_LOOK[b.id] || A2_LOOK.eng, wallTop = H - 42, inset = Math.min(52, W * .18);
  a2Shingles(g, [[0, wallTop + 4], [inset, 6], [W - inset, 6], [W, wallTop + 4]], L.roof);
  a2Shingles(g, [[0, wallTop + 4], [inset, 6], [inset, wallTop * .55]], shade(L.roof, .12)); a2Shingles(g, [[W, wallTop + 4], [W - inset, 6], [W - inset, wallTop * .55]], shade(L.roof, -.22));
  a2Poly(g, [[inset, 6], [W - inset, 6], [W - inset - 5, 0], [inset + 5, 0]], shade(L.roof, .28));
  // chimney, skylights and a plant unit
  a2Brick(g, W - inset - 34, 8, 20, 34, '#96523c'); a2P(g, W - inset - 37, 4, 26, 6, '#6a625a'); a2P(g, W - inset - 31, 0, 6, 4, '#2c2c30'); a2P(g, W - inset - 21, 0, 6, 4, '#2c2c30');
  for (let i = 0; i < Math.floor((W - 2 * inset - 70) / 40); i++) { const x = inset + 14 + i * 40, y = wallTop * .5; a2Poly(g, [[x, y + 16], [x + 24, y + 16], [x + 20, y], [x + 4, y]], '#1f2c46'); a2Poly(g, [[x + 3, y + 14], [x + 12, y + 14], [x + 13, y + 2], [x + 6, y + 2]], '#4f70a0'); }
  // upper storey
  a2Brick(g, 3, wallTop + 4, W - 6, 38, L.brick); a2P(g, 3, wallTop + 4, W - 6, 5, 'rgba(0,0,0,.32)'); a2P(g, 3, wallTop + 4, 4, 38, shade(L.brick, .14)); a2P(g, W - 7, wallTop + 4, 4, 38, shade(L.brick, -.25));
  for (let x = 16; x + 26 < W - 10; x += 46) a2Window(g, x, wallTop + 14, 26, 19, false);
  a2P(g, 0, wallTop, W, 4, '#e6dfd0'); a2P(g, 0, wallTop + 4, W, 2, 'rgba(0,0,0,.35)'); a2P(g, 3, H - 3, W - 6, 3, '#e0d8c6');
  b.chimney = { x: W - inset - 24, y: 4 };
  return c;
};
buildFacadeOffice = function (b) {
  const W = b.w * 32, { c, g } = a2C(W, 32), L = A2_LOOK[b.id] || A2_LOOK.eng, dl = b.door * 16 * 2;
  a2Brick(g, 3, 0, W - 6, 32, L.brick); a2P(g, 3, 0, 4, 32, shade(L.brick, .14)); a2P(g, W - 7, 0, 4, 32, shade(L.brick, -.25)); a2P(g, 3, 28, W - 6, 4, '#8a8378'); a2P(g, 3, 28, W - 6, 1, '#b4ada2');
  const d16 = b.door * 16, w16 = b.w * 16, win = wx => a2Window(g, wx * 2, 5, 44, 20, wx % 2 === 0);
  for (let x = 6; x + 22 < d16 - 4; x += 27) win(x);
  for (let x = d16 + 24; x + 22 < w16 - 4; x += 27) win(x);
  a2P(g, dl - 2, 2, 36, 30, '#3a2a22'); a2P(g, dl + 1, 5, 30, 27, '#2f4858'); a2P(g, dl + 3, 7, 12, 22, '#8fc4dc'); a2P(g, dl + 17, 7, 12, 22, '#8fc4dc'); a2Poly(g, [[dl + 4, 7], [dl + 10, 7], [dl + 4, 22]], 'rgba(255,255,255,.4)'); a2P(g, dl + 15, 7, 2, 25, '#f4efe2'); a2P(g, dl + 12, 20, 2, 4, '#ffd24a'); a2P(g, dl + 18, 20, 2, 4, '#ffd24a'); a2P(g, dl - 6, 30, 44, 2, '#d9d0bd');
  [dl - 10, dl + 38].forEach(x => { a2P(g, x, 9, 4, 9, '#23262e'); a2P(g, x + 1, 11, 2, 4, '#ffe9a8'); });
  return c;
};
buildCanopy = function (b) {
  const { c, g } = a2C(128, 24), col = b.pal.accent;
  a2Poly(g, [[36, 2], [92, 2], [100, 14], [28, 14]], shade(col, -.3)); a2P(g, 36, 2, 56, 2, shade(col, .25)); for (let x = 29; x < 98; x += 12) { a2P(g, x, 12, 11, 4, col); a2Poly(g, [[x, 16], [x + 11, 16], [x + 5.5, 21]], col); }
  a2P(g, 29, 22, 70, 2, 'rgba(0,0,0,.18)'); return c;
};

// ---------- ground: depth and detail on top of the map ----------
{ const _bg = buildGround; buildGround = function (grid) {
  const c = _bg(grid), g = c.getContext('2d'), rnd = rngf(91), rr = (a, b) => a + rnd() * (b - a), one = a => a[(rnd() * a.length) | 0];
  const at = (x, y) => (grid[y] && grid[y][x]) || 'g';
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = at(tx, ty), x = tx * 32, y = ty * 32;
    if (t === 'g') {
      if (rnd() < .5) { g.fillStyle = one(['rgba(46,110,40,.16)', 'rgba(175,215,90,.14)', 'rgba(30,80,40,.12)']); g.beginPath(); g.ellipse(x + rr(6, 26), y + rr(6, 26), rr(8, 20), rr(5, 12), 0, 0, 7); g.fill(); }
      for (let i = 0; i < 9; i++) a2P(g, x + rr(0, 31), y + rr(0, 28), 1, rr(2, 4), one(['#4f8a36', '#8cc861', '#5c9a3e', '#a4d66a']));
      if (rnd() < .05) { const fx = x + rr(6, 24), fy = y + rr(6, 24), col = one(['#fff3a8', '#ffffff', '#ff9ab0', '#c9a4ff']); for (let k = 0; k < 4; k++) { const a = fx + rr(-6, 6), bb = fy + rr(-4, 4); a2P(g, a, bb, 2, 2, col); a2P(g, a, bb + 2, 1, 2, '#3f7a30'); } }
      if (rnd() < .02) { a2P(g, x + 8, y + 18, 12, 6, '#8d9088'); a2P(g, x + 10, y + 16, 7, 3, '#a8aba2'); a2P(g, x + 8, y + 24, 13, 2, 'rgba(0,0,0,.2)'); }
    } else {
      const grain = t === 'r' || t === 'k' ? ['rgba(255,255,255,.07)', 'rgba(0,0,0,.14)'] : ['rgba(255,255,255,.14)', 'rgba(90,75,60,.22)'];
      for (let i = 0; i < 22; i++) a2P(g, x + rr(0, 31), y + rr(0, 31), 1, 1, one(grain));
      if ((t === 'r' || t === 'k') && rnd() < .025) { a2P(g, x + 9, y + 12, 14, 8, '#2c2e34'); for (let i = 0; i < 4; i++) a2P(g, x + 11 + i * 3, y + 13, 1, 6, '#6a6d76'); }
      // kerbs where hard ground meets grass or road
      [[0, -1, 0, 0, 32, 3], [0, 1, 0, 29, 32, 3], [-1, 0, 0, 0, 3, 32], [1, 0, 29, 0, 3, 32]].forEach(([dx, dy, ox, oy, w, h]) => { const n = at(tx + dx, ty + dy); if (n === 'g') { a2P(g, x + ox, y + oy, w, h, '#e6e0d0'); a2P(g, x + ox + (dx > 0 ? -1 : 0), y + oy + (dy > 0 ? -1 : dy < 0 ? 3 : 0), dx ? 1 : w, dy ? 1 : h, 'rgba(0,0,0,.28)'); } else if (t !== 'r' && n === 'r') a2P(g, x + ox, y + oy, w, h, '#c9c2b2'); });
    }
  }
  // tufts along every lawn edge soften the grid
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) if (at(tx, ty) !== 'g') [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { if (at(tx + dx, ty + dy) !== 'g') return; for (let i = 0; i < 6; i++) { const px = tx * 32 + (dx < 0 ? rr(-3, 1) : dx > 0 ? rr(30, 34) : rr(0, 30)), py = ty * 32 + (dy < 0 ? rr(-3, 1) : dy > 0 ? rr(30, 34) : rr(0, 30)); a2P(g, px, py, 2, 3, one(['#5c9a3e', '#78b64e', '#4f8a36'])); } });
  return c;
}; }

// ---------- trees built from leaf clumps ----------
function a2Tree(kind, seed) {
  const { c, g } = a2C(72, 92), r = rngf(seed), cx = 36, clampI = v => Math.max(1, Math.min(4, Math.round(v)));
  const pal = { oak: ['#24522c', '#347238', '#4c9444', '#72b852', '#a4d66a'], pine: ['#163a30', '#20543e', '#2c7050', '#43906a', '#68b088'], autumn: ['#7a3020', '#a84a28', '#cf6a30', '#e8963a', '#f8c858'] }[kind];
  a2P(g, cx - 3, 54, 7, 35, '#6a4228'); a2P(g, cx - 3, 54, 2, 35, '#8a5a38'); a2P(g, cx + 2, 54, 2, 35, '#4a2e1a'); a2P(g, cx - 7, 86, 15, 4, '#4f321c');
  const leaf = (x, y, s, col) => { a2P(g, x, y + 1, s, s - 1, col); a2P(g, x + 1, y, s - 2, 1, col); };
  if (kind === 'pine') { for (let t = 0; t < 5; t++) { const top = 4 + t * 12, half = 11 + t * 4.4; for (let i = 0; i < 90; i++) { const v = r(), x = cx + (r() * 2 - 1) * half * v, y = top + v * 22; leaf(x - 2, y, 4, pal[clampI(2.6 - (x - cx) / half * 1.6 - v * 1.2 + r())]); } } }
  else { const blobs = [[36, 34, 24], [20, 44, 16], [52, 44, 16], [36, 19, 16], [24, 26, 13], [49, 27, 13]];
    blobs.forEach(([bx, by, br]) => { g.fillStyle = pal[0]; g.beginPath(); g.arc(bx, by + 2, br * .86, 0, 7); g.fill(); });
    blobs.forEach(([bx, by, br]) => { for (let i = 0; i < br * br * .55; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * br, x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d; leaf(x - 2, y - 2, r() < .7 ? 4 : 3, pal[clampI(2 - (x - bx) / br * .9 - (y - by) / br * 1.4 + (r() - .5) * 1.6)]); } }); }
  return c;
}
buildTree = v => a2Tree(['oak', 'pine', 'autumn'][v] || 'oak', 97 * (v + 3));

buildLamp = function () {
  const { c, g } = a2C(22, 58);
  a2P(g, 6, 53, 10, 4, '#23262e'); a2P(g, 9, 16, 4, 38, '#2e323c'); a2P(g, 9, 16, 1, 38, '#4a505c'); a2P(g, 4, 3, 14, 2, '#23262e'); a2P(g, 5, 5, 12, 10, '#ffe9a8'); a2P(g, 5, 5, 2, 10, '#23262e'); a2P(g, 15, 5, 2, 10, '#23262e'); a2P(g, 10, 5, 1, 10, '#c9a860'); a2P(g, 4, 15, 14, 2, '#23262e'); a2P(g, 8, 0, 6, 3, '#23262e'); return c;
};
buildBench = function () {
  const { c, g } = a2C(40, 28);
  a2P(g, 2, 2, 36, 5, '#a8744a'); a2P(g, 2, 2, 36, 1, '#c99462'); a2P(g, 2, 9, 36, 4, '#8a5a38'); a2P(g, 1, 16, 38, 6, '#b8855a'); a2P(g, 1, 16, 38, 1, '#d8a878'); a2P(g, 3, 22, 3, 6, '#2a2a30'); a2P(g, 34, 22, 3, 6, '#2a2a30'); a2P(g, 1, 0, 2, 22, '#3a3a40'); a2P(g, 37, 0, 2, 22, '#3a3a40'); return c;
};

// ---------- cars seen from above and slightly behind: four body shapes ----------
buildCar = function (col) {
  const i = Math.max(0, CAR_COLS.indexOf(col)), kind = ['hatch', 'saloon', 'van', 'pickup'][i % 4], { c, g } = a2C(28, 46), d = shade(col, -.32), l = shade(col, .28);
  const body = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
  [[1, 7], [23, 7], [1, 30], [23, 30]].forEach(([x, y]) => body(x, y, 4, 10, 2, '#15161a'));
  body(3, 1, 22, 44, 6, d); body(3, 1, 22, 40, 6, col); a2P(g, 5, 3, 18, 2, l); a2P(g, 5, 5, 2, 30, l);
  if (kind === 'van') { body(5, 12, 18, 29, 2, shade(col, .1)); for (let y = 18; y < 40; y += 5) a2P(g, 6, y, 16, 1, d); a2Poly(g, [[6, 12], [22, 12], [21, 6], [7, 6]], '#8fbcd8'); }
  else { const rear = kind === 'pickup' ? 24 : kind === 'saloon' ? 30 : 36;
    a2Poly(g, [[6, 17], [22, 17], [20, 11], [8, 11]], '#8fbcd8'); a2Poly(g, [[9, 12], [13, 12], [10, 16]], 'rgba(255,255,255,.6)'); body(6, 17, 16, rear - 21, 3, shade(col, .14)); a2P(g, 8, 19, 12, 1, l); a2Poly(g, [[8, rear - 4], [20, rear - 4], [22, rear + 1], [6, rear + 1]], '#6f9cbc');
    if (kind === 'pickup') { body(6, 27, 16, 14, 2, d); for (let x = 8; x < 20; x += 4) a2P(g, x, 29, 1, 10, '#111418'); } }
  a2P(g, 1, 15, 3, 3, d); a2P(g, 24, 15, 3, 3, d); a2P(g, 5, 1, 5, 2, '#fff3b0'); a2P(g, 18, 1, 5, 2, '#fff3b0'); a2P(g, 5, 42, 5, 2, '#e0503a'); a2P(g, 18, 42, 5, 2, '#e0503a'); a2P(g, 11, 41, 6, 3, '#e8e8ee');
  return c;
};

// ---------- shops with proper fronts ----------
function a2Shop(sc, colHex, mine, big) {
  const key = `a2shop_${colHex.slice(1)}_${mine ? 1 : 0}_${big ? 1 : 0}`; if (sc.textures.exists(key)) return key;
  const W = big ? 84 : 54, H = big ? 82 : 58, { c, g } = a2C(W, H), top = big ? 22 : 16, wallY = top + (big ? 20 : 14), wall = mine ? '#f1e2c0' : '#d9d3cd';
  a2P(g, 3, wallY - 4, W - 6, H - wallY + 2, wall); for (let y = wallY; y < H - 4; y += 6) a2P(g, 3, y, W - 6, 1, shade(wall, -.08)); a2P(g, 3, wallY - 4, 3, H - wallY + 2, shade(wall, .2)); a2P(g, W - 6, wallY - 4, 3, H - wallY + 2, shade(wall, -.25));
  const roofCol = mine ? '#a8483c' : '#6a6478'; a2Shingles(g, big ? [[0, wallY], [10, top - 8], [W - 10, top - 8], [W, wallY]] : [[0, wallY], [W / 2, top - 8], [W, wallY]], roofCol); a2P(g, 0, wallY - 2, W, 3, '#f4efe2'); a2P(g, 0, wallY + 1, W, 2, 'rgba(0,0,0,.3)');
  const ay = wallY + 4; for (let x = 3, i = 0; x < W - 6; x += big ? 10 : 8, i++) { const s = big ? 10 : 8; a2P(g, x, ay, Math.min(s, W - 3 - x), 7, i % 2 ? '#fff6e6' : colHex); g.fillStyle = i % 2 ? '#fff6e6' : colHex; g.beginPath(); g.arc(x + s / 2, ay + 7, s / 2, 0, Math.PI); g.fill(); }
  const wy = ay + 13, wh = H - wy - 5, ww = W - (big ? 36 : 26); a2P(g, 7, wy - 1, ww, wh + 2, '#3d2a22'); a2P(g, 9, wy + 1, ww - 4, wh - 2, mine ? '#9cd4e8' : '#8496a8'); a2P(g, 9, wy + wh - 6, ww - 4, 5, '#c99462'); for (let x = 11; x < 7 + ww - 8; x += 7) a2P(g, x, wy + wh - 10, 5, 4, a2Of(['#c07a34', '#e88a9a', '#f4e0a0', '#7ab04a'])); a2Poly(g, [[10, wy + 1], [17, wy + 1], [10, wy + wh - 6]], 'rgba(255,255,255,.3)');
  const dx = W - (big ? 24 : 17); a2P(g, dx - 1, wy - 1, big ? 17 : 12, H - wy + 1, '#3d2a22'); a2P(g, dx + 1, wy + 1, big ? 13 : 8, H - wy - 3, mine ? '#3f7a5a' : '#5a5a68'); a2P(g, dx + 3, wy + 3, big ? 9 : 4, 8, '#bfe0ee');
  a2P(g, 1, H - 4, W - 2, 3, '#b8b0a0');
  if (mine) { a2P(g, W - 9, 0, 2, top, '#f4efe2'); a2P(g, W - 7, 0, 7, 6, '#2fb8a4'); }
  sc.textures.addCanvas(key, c); return key;
}
const a2Sc = () => (typeof UI !== 'undefined' && UI.sc && UI.sc.add ? UI.sc : null);
streetPaint = function (o, id) { const sc = a2Sc(); if (!sc) return; const mine = id === 'you', col = '#' + ownerCol(id).toString(16).padStart(6, '0'), key = a2Shop(sc, col, mine, false); o.g.clear(); o.g.fillStyle(0x000000, .22).fillEllipse(4, 2, 58, 11); if (!o.img) { o.img = sc.add.image(0, 4, key).setOrigin(.5, 1); o.box.add(o.img); } else o.img.setTexture(key); };
moSyncShops = function () {
  const sc = a2Sc(); if (!sc || !SIM.biz) return; const L = SIM.biz.shops || [];
  for (let i = L.length - 1; i >= 0; i--) if (!MO_SPOTS[L[i].spot]) { const used = new Set(L.map(x => x.spot)), free = MO_SPOTS.findIndex((x, k) => !used.has(k)); if (free < 0) L.splice(i, 1); else L[i].spot = free; }
  while (moDrawn.length > L.length) moDrawn.pop().destroy();
  for (let i = moDrawn.length; i < L.length; i++) {
    const s = L[i], p = moShopXY(s), g = sc.add.graphics(); g.fillStyle(0x000000, .22).fillEllipse(4, 2, 62, 12);
    const img = sc.add.image(0, 4, a2Shop(sc, s.c, true, false)).setOrigin(.5, 1), tx = sc.add.text(0, -60, s.n, { fontFamily: 'Pixelify Sans, monospace', fontSize: '11px', color: '#ffffff', backgroundColor: '#0D223E', padding: { x: 4, y: 2 } }).setOrigin(.5, 1); tx.setResolution(3);
    const box = sc.add.container(p.x, p.y, [g, img, tx]).setDepth(p.y); moDrawn.push(box); if (s.born) { delete s.born; box.setScale(0); sc.tweens.add({ targets: box, scale: 1, duration: 500, ease: 'Back.easeOut' }); } }
};
{ const _hd = heroDraw; heroDraw = function () { _hd.apply(this, arguments); const sc = a2Sc(); if (!sc) return; heroGfx.forEach((o, i) => { if (!o || o.a2 === o.sig) return; o.a2 = o.sig; const h = HEROES[i], won = o.sig === 'w' || o.sig === 'r', key = a2Shop(sc, o.sig === 'l' ? '#6a6a7a' : h.col, won, true);
  o.g.clear(); o.g.fillStyle(0x000000, .24).fillEllipse(6, 2, 92, 15); if (!o.img) { o.img = sc.add.image(0, 4, key).setOrigin(.5, 1); o.box.addAt(o.img, 1); } else o.img.setTexture(key); o.tx.setY(-84); }); }; }

// ---------- roofs stay on until you click a building ----------
const a2Lifted = {};
const a2Inside = (b, x, y) => { const tx = Math.floor(x / TILE), ty = Math.floor((y - 8) / TILE); return tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h; };
window.roofOpen = b => { if (a2Lifted[b.id]) return true; const s = SIM.selected && SIM.byId[SIM.selected], sc = a2Sc(); if (!s || !sc) return false; const v = sc.vs(s); return !v.off && a2Inside(b, v.x, v.y); };
{ const _au = AgentView.prototype.update; AgentView.prototype.update = function () { _au.apply(this, arguments); const sc = this.sc; if (!this.a || !sc.bviews) return; const v = sc.vs(this.a); if (v.off) return;
  if (Object.values(sc.bviews).some(bv => bv.rv > .6 && a2Inside(bv.b, v.x, v.y))) [this.spr, this.shadow, this.name, this.lab, this.ring, this.hold, this.sp && this.sp.c, this.th && this.th.c, this.sel].forEach(o => o && o.setVisible(false));
  else { if (this.spr) this.spr.setVisible(true); if (this.sel) this.sel.setVisible(true); } }; }

// ---------- the scene: countryside past the edge, sun shadows, shop lights ----------
{ const _ra = registerArt; registerArt = function (scene, grid) { _ra(scene, grid); const T = scene.textures;
  // forest tile for beyond the map
  const f = a2C(256, 256), r = rngf(5); a2P(f.g, 0, 0, 256, 256, '#5a8c40'); for (let i = 0; i < 1400; i++) a2P(f.g, r() * 255, r() * 255, 2, 3, a2Of(['#4f8038', '#679a48', '#48762f'])); const trees = [a2Tree('oak', 11), a2Tree('pine', 23)];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (r() > .25) f.g.drawImage(trees[r() < .5 ? 0 : 1], x * 64 + r() * 4 - 6, y * 64 - 26 + r() * 6);
  if (T.exists('a2forest')) T.remove('a2forest'); T.addCanvas('a2forest', f.c);
  // puddles with a ragged edge and a glint, not a flat disc
  const p = a2C(96, 32), pr = rngf(8); for (let i = 0; i < 16; i++) { p.g.fillStyle = 'rgba(70,100,140,.28)'; p.g.beginPath(); p.g.ellipse(18 + pr() * 60, 10 + pr() * 12, 6 + pr() * 14, 3 + pr() * 5, 0, 0, 7); p.g.fill(); } a2P(p.g, 30, 13, 14, 1, 'rgba(220,235,255,.55)'); a2P(p.g, 52, 17, 8, 1, 'rgba(220,235,255,.4)');
  if (T.exists('puddle')) T.remove('puddle'); T.addCanvas('puddle', p.c);
}; }
{ const _cr = TownScene.prototype.create; TownScene.prototype.create = function () { _cr.apply(this, arguments);
  this.add.tileSprite(-1792, -1280, MW * TILE + 3584, MH * TILE + 2560, 'a2forest').setOrigin(0).setDepth(-5);
  this.a2Shadow = this.add.graphics().setDepth(2.6); this.a2Min = -999;
  this.input.on('pointerup', p => { if (Math.hypot(p.upX - p.downX, p.upY - p.downY) > 8 || document.querySelector('.jcard') || (p.event && p.event.target !== this.game.canvas)) return; const w = this.cameras.main.getWorldPoint(p.x, p.y);
    const hit = Object.values(this.bviews).find(v => w.x >= v.b.x * TILE && w.x < (v.b.x + v.b.w) * TILE && w.y >= v.b.y * TILE && w.y < (v.b.y + v.b.h) * TILE); if (hit) a2Lifted[hit.b.id] = !a2Lifted[hit.b.id]; }); }; }
{ const _up = TownScene.prototype.updateProps; TownScene.prototype.updateProps = function (vm, dt) { _up.apply(this, arguments);
  if (this.night > .1) [...(typeof streetG !== 'undefined' ? streetG.map(o => o && o.box) : []), ...moDrawn, ...heroGfx.map(o => o && o.box)].forEach(box => { if (box && box.visible) this.addLight(box.x - 6, box.y - 12, 46, [255, 196, 120], .7 * this.night); });
  if (this.night > .1) Object.values(this.bviews).forEach(v => { if (v.rv < .6) return; const b = v.b, y = (b.y + b.h - (b.facing === 's' ? 1 : 0)) * TILE - 18; for (let x = 16; x + 26 < b.w * 32 - 10; x += 92) this.addLight(b.x * TILE + x + 24, y, 44, [255, 205, 130], .85 * this.night); });
  if (!this.a2Shadow || Math.abs(SIM.min - this.a2Min) < 12) return; this.a2Min = SIM.min;
  const h = (SIM.min % 1440) / 60, dx = clamp((h - 13) / 6, -1.2, 1.2), day = h > 6.5 && h < 19.5, G = this.a2Shadow; G.clear(); G.setAlpha(day ? .26 : 0);
  const cast = (x0, x1, y, height) => { G.fillStyle(0x0a1020, 1); G.fillPoints([{ x: x0, y: y - 2 }, { x: x1, y: y - 2 }, { x: x1 + dx * height, y: y + height * .24 }, { x: x0 + dx * height, y: y + height * .24 }], true); };
  Object.values(this.bviews).forEach(v => cast(v.b.x * TILE + 3, (v.b.x + v.b.w) * TILE - 3, (v.b.y + v.b.h) * TILE, 76));
  this.trees.forEach(t => { if (t.sh) { t.sh.setPosition(t.x + dx * 30, t.y - 2).setScale(1.2 + Math.abs(dx) * .5, .5).setAlpha(day ? .55 : .25); } });
}; }
{ const st = document.createElement('style'); st.textContent = '#szfall{opacity:.45}'; document.head.appendChild(st); }
// a closed roof hides the floor beneath it, so nothing shows around the slopes
{ const _ub = TownScene.prototype.updateBuildings; TownScene.prototype.updateBuildings = function () { _ub.apply(this, arguments); Object.values(this.bviews).forEach(v => v.interior.setAlpha(1 - v.rv)); }; }
window.ART2 = 1;
