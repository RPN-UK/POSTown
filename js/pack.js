// ===== Outdoor art from the Kenney "RPG Urban Pack" (CC0, kenney.nl). Office interiors and people are unchanged. =====
// Loaded before main.js. 27 tiles a row, 16px each, drawn at double size to match the town's 32px grid.
let KP = null, KPG = null;   // the sheet, and a copy with its teal greens shifted to lawn green
const kpC = (w, h) => cv(w, h);
const kpT = (g, i, x, y, src) => g.drawImage(src || KP, (i % 27) * 16, Math.floor(i / 27) * 16, 16, 16, Math.round(x), Math.round(y), 32, 32);
const kpTint = filter => { const { c, g } = kpC(KP.width, KP.height); g.filter = filter; g.drawImage(KP, 0, 0); return c; };
const kpMid = (i, n) => i === 0 ? 0 : i === n - 1 ? 2 : 1;
const KP_ROOF = { grey: [[89, 90, 91], [116, 117, 118], [143, 144, 145]], sand: [[81, 82, 83], [108, 109, 110], [135, 136, 137]] };
const KP_WALL = { red: [[17, 18, 19], [71, 72, 73]], orange: [[125, 126, 127], [179, 180, 181]] };
const KP_LOOK = { hq: { roof: 'grey', top: 'sand', wall: 'red' }, eng: { roof: 'grey', top: 'sand', wall: 'red' }, sales: { roof: 'sand', top: 'grey', wall: 'orange' } };
const kpSlice = (g, set, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) kpT(g, set[kpMid(j, h)][kpMid(i, w)], x + i * 32, y + j * 32); };

// ---------- ground ----------
buildGround = function (grid) {
  const { c, g } = kpC(MW * TILE, MH * TILE), at = (x, y) => (grid[y] && grid[y][x]) || 'g';
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = at(tx, ty), x = tx * 32, y = ty * 32, G = (dx, dy) => at(tx + dx, ty + dy) === 'g';
    kpT(g, 28, x, y, KPG);
    if (t === 's' || t === 'p' || t === 't') { const n = G(0, -1), s = G(0, 1), w = G(-1, 0), e = G(1, 0); kpT(g, n && w ? 8 : n && e ? 10 : s && w ? 62 : s && e ? 64 : n ? 9 : s ? 63 : w ? 35 : e ? 37 : 36, x, y); }
    else if (t === 'r') kpT(g, ty === 10 ? 434 : tx === 25 ? 462 : 468, x, y);
    else if (t === 'k') kpT(g, ty !== 8 && ty !== 10 && tx % 3 === 0 ? 461 : 468, x, y);
    else if (hash(tx * 3, ty * 5) > .965) kpT(g, 265, x, y, KPG);
  }
  FLOWERS.forEach(([fx, fy]) => kpT(g, 292, fx * 32, fy * 32, KPG));
  return c;
};

// ---------- buildings: the roof and upper wall lift together ----------
buildRoofHip = function (b) {
  const W = b.w * 32, H = (b.h - 1) * 32, { c, g } = kpC(W, H), L = KP_LOOK[b.id] || KP_LOOK.hq, south = b.facing === 's', wallRows = south ? 1 : 2, rows = b.h - 1 - wallRows, wall = KP_WALL[L.wall];
  kpSlice(g, KP_ROOF[L.roof], 0, 0, b.w, rows);
  const iw = Math.min(4, b.w - 5), ih = Math.min(3, rows - 1), ix = W - (iw + 1.5) * 32;
  if (ih > 1) { g.fillStyle = 'rgba(20,16,40,.22)'; g.fillRect(ix + 8, 41, iw * 32, ih * 32); kpSlice(g, KP_ROOF[L.top], ix, 32, iw, ih); kpT(g, 363, ix + 32, 54); }
  kpT(g, 270, 32, 40); kpT(g, 271, 64, 40); kpT(g, 270, 32, 78); if (rows > 3) { kpT(g, 390, 96, 80); kpT(g, 390, 128, 80); }
  for (let i = 0; i < b.w; i++) kpT(g, wall[0][kpMid(i, b.w)], i * 32, rows * 32);
  if (!south) for (let i = 0; i < b.w; i++) kpT(g, wall[1][kpMid(i, b.w)], i * 32, (rows + 1) * 32);
  for (let i = 1; i < b.w - 1; i += 2) kpT(g, 363, i * 32, rows * 32);
  if (!south) { for (let i = 1; i < b.w - 1; i += 2) if (Math.abs(i - b.door - .5) > 1.6) kpT(g, 390, i * 32, (rows + 1) * 32); kpT(g, 412, b.door * 32, (rows + 1) * 32); kpT(g, 413, (b.door + 1) * 32, (rows + 1) * 32); [328, 329, 329, 330].forEach((t, k) => kpT(g, t, (b.door - 1 + k) * 32, rows * 32 + 12)); }
  b.chimney = { x: 48, y: 40 };
  return c;
};
const kpOldFacade = buildFacadeOffice;
buildFacadeOffice = function (b) {
  const { c, g } = kpC(b.w * 32, 32), L = KP_LOOK[b.id] || KP_LOOK.hq;
  if (b.facing !== 's') { for (let i = 0; i < b.w; i++) kpT(g, KP_ROOF[L.roof][0][kpMid(i, b.w)], i * 32, 0); return c; }
  for (let i = 0; i < b.w; i++) kpT(g, KP_WALL[L.wall][1][kpMid(i, b.w)], i * 32, 0);
  for (let i = 1; i < b.w - 1; i += 2) if (Math.abs(i - b.door - .5) > 1.6) kpT(g, 390, i * 32, 0);
  kpT(g, 412, b.door * 32, 0); kpT(g, 413, (b.door + 1) * 32, 0);
  return c;
};
buildCanopy = function (b) { const { c, g } = kpC(128, 24); if (b.facing === 's') [328, 329, 329, 330].forEach((t, k) => kpT(g, t, k * 32, -8)); return c; };

// ---------- trees, street furniture and cars ----------
const kpStack = (tiles, src) => { const { c, g } = kpC(32, tiles.length * 32); tiles.forEach((t, i) => kpT(g, t, 0, i * 32, src)); return c; };
buildTree = v => v === 2 ? kpStack([313, 340]) : v === 1 ? kpStack([265], KPG) : kpStack([232, 259], KPG);
buildLamp = () => kpStack([164, 191]);
buildBench = () => kpStack([381]);
// five body shapes, recoloured so the car park is not all orange and red
const KP_CARS = [[449, 476, 'none'], [395, 422, 'hue-rotate(175deg)'], [398, 425, 'grayscale(1) brightness(1.35)'], [452, 479, 'grayscale(1) brightness(.55)'], [399, 426, 'grayscale(1)'], [395, 422, 'none'], [399, 426, 'none'], [398, 425, 'grayscale(.8) brightness(1.1)']];
buildCar = col => { const i = Math.max(0, CAR_COLS.indexOf(col)), [a, b, f] = KP_CARS[i % KP_CARS.length], { c, g } = kpC(32, 64); g.filter = f; kpT(g, a, 0, 0); kpT(g, b, 0, 32); return c; };

// ---------- shops around town ----------
function kpShop(sc, colHex, mine, big) {
  const key = `kpshop_${colHex.slice(1)}_${mine ? 1 : 0}_${big ? 1 : 0}`; if (sc.textures.exists(key)) return key;
  const n = big ? 3 : 2, W = n * 32, { c, g } = kpC(W, 80), wall = mine || big ? KP_WALL.orange : KP_WALL.red;
  for (let i = 0; i < n; i++) { const k = kpMid(i, n); kpT(g, KP_ROOF.sand[0][k], i * 32, 0); kpT(g, wall[0][k], i * 32, 24); kpT(g, wall[1][k], i * 32, 48); }
  for (let i = 0; i < n - 1; i++) kpT(g, i ? 388 : 386, i * 32, 48); kpT(g, 339, (n - 1) * 32, 48);
  // the awning carries the owner's colour
  for (let x = 0; x < W; x += 8) { g.fillStyle = (x / 8) % 2 ? '#fdf4e3' : colHex; g.fillRect(x, 36, 8, 9); g.beginPath(); g.arc(x + 4, 45, 4, 0, Math.PI); g.fill(); }
  g.fillStyle = 'rgba(30,24,50,.35)'; g.fillRect(0, 34, W, 2);
  if (mine) { g.fillStyle = '#f4efe2'; g.fillRect(W - 8, 0, 2, 22); g.fillStyle = '#2fb8a4'; g.fillRect(W - 6, 0, 6, 6); }
  sc.textures.addCanvas(key, c); return key;
}
const kpSc = () => (typeof UI !== 'undefined' && UI.sc && UI.sc.add ? UI.sc : null);
streetPaint = function (o, id) { const sc = kpSc(); if (!sc) return; const mine = id === 'you', key = kpShop(sc, '#' + ownerCol(id).toString(16).padStart(6, '0'), mine, false); o.g.clear(); o.g.fillStyle(0x000000, .2).fillRect(-28, -2, 62, 7); if (!o.img) { o.img = sc.add.image(0, 2, key).setOrigin(.5, 1); o.box.add(o.img); } else o.img.setTexture(key); };
moSyncShops = function () {
  const sc = kpSc(); if (!sc || !SIM.biz) return; const L = SIM.biz.shops || [];
  for (let i = L.length - 1; i >= 0; i--) if (!MO_SPOTS[L[i].spot]) { const used = new Set(L.map(x => x.spot)), free = MO_SPOTS.findIndex((x, k) => !used.has(k)); if (free < 0) L.splice(i, 1); else L[i].spot = free; }
  while (moDrawn.length > L.length) moDrawn.pop().destroy();
  for (let i = moDrawn.length; i < L.length; i++) {
    const s = L[i], p = moShopXY(s), g = sc.add.graphics(); g.fillStyle(0x000000, .2).fillRect(-28, -2, 62, 7);
    const img = sc.add.image(0, 2, kpShop(sc, s.c, true, false)).setOrigin(.5, 1), tx = sc.add.text(0, -80, s.n, { fontFamily: 'Pixelify Sans, monospace', fontSize: '11px', color: '#ffffff', backgroundColor: '#2b2a45', padding: { x: 4, y: 2 } }).setOrigin(.5, 1); tx.setResolution(3);
    const box = sc.add.container(p.x, p.y, [g, img, tx]).setDepth(p.y); moDrawn.push(box); if (s.born) { delete s.born; box.setScale(0); sc.tweens.add({ targets: box, scale: 1, duration: 500, ease: 'Back.easeOut' }); } }
};
{ const _hd = heroDraw; heroDraw = function () { _hd.apply(this, arguments); const sc = kpSc(); if (!sc) return; heroGfx.forEach((o, i) => { if (!o || o.kp === o.sig) return; o.kp = o.sig; const h = HEROES[i], won = o.sig === 'w' || o.sig === 'r', key = kpShop(sc, o.sig === 'l' ? '#6a6a7a' : h.col, won, true);
  o.g.clear(); o.g.fillStyle(0x000000, .2).fillRect(-44, -2, 94, 8); if (!o.img) { o.img = sc.add.image(0, 2, key).setOrigin(.5, 1); o.box.addAt(o.img, 1); } else o.img.setTexture(key); o.tx.setY(-82); }); }; }

// ---------- offices are open to view by day, and whenever someone is working in them ----------
const kpInside = (b, x, y) => { const tx = Math.floor(x / TILE), ty = Math.floor((y - 8) / TILE); return tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h; };
window.roofOpen = b => { const h = (SIM.min % 1440) / 60; if (h >= 7 && h < 19) return true; const sc = kpSc(); return !!sc && SIM.agents.some(a => { const v = sc.vs(a); return !v.off && kpInside(b, v.x, v.y); }); };
{ const _au = AgentView.prototype.update; AgentView.prototype.update = function () { _au.apply(this, arguments); const sc = this.sc; if (!this.a || !sc.bviews) return; const v = sc.vs(this.a); if (v.off) return;
  if (Object.values(sc.bviews).some(bv => bv.rv > .6 && kpInside(bv.b, v.x, v.y))) [this.spr, this.shadow, this.name, this.lab, this.ring, this.hold, this.sp && this.sp.c, this.th && this.th.c, this.sel].forEach(o => o && o.setVisible(false));
  else { if (this.spr) this.spr.setVisible(true); if (this.sel) this.sel.setVisible(true); } }; }
{ const _ub = TownScene.prototype.updateBuildings; TownScene.prototype.updateBuildings = function () { _ub.apply(this, arguments); Object.values(this.bviews).forEach(v => { v.interior.setAlpha(1 - v.rv);
  // the two north-facing offices show their own front wall again once the roof is off
  if (v.b.facing !== 's') { const key = v.rv < .5 ? 'fac_in_' + v.b.id : 'fac_' + v.b.id; if (v.fac.texture.key !== key) v.fac.setTexture(key); } }); }; }

// ---------- load the sheet, then wire into the scene ----------
TownScene.prototype.preload = function () { this.load.image('kpack', 'assets/kenney-urban/tilemap_packed.png'); };
{ const _ra = registerArt; registerArt = function (scene, grid) {
  KP = scene.textures.get('kpack').getSourceImage(); KPG = kpTint('hue-rotate(-48deg) saturate(.85) brightness(.96)');
  _ra(scene, grid);
  BLIST.forEach(b => { const k = 'fac_in_' + b.id; if (scene.textures.exists(k)) scene.textures.remove(k); scene.textures.addCanvas(k, kpOldFacade(b)); });
  const f = kpC(256, 256), r = rngf(5); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) kpT(f.g, 28, x * 32, y * 32, KPG);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (r() > .35) { const bx = x * 64 + Math.floor(r() * 24), by = y * 64; kpT(f.g, 232, bx, by, KPG); kpT(f.g, 259, bx, by + 32, KPG); }
  if (scene.textures.exists('kpforest')) scene.textures.remove('kpforest'); scene.textures.addCanvas('kpforest', f.c);
}; }
{ const _cr = TownScene.prototype.create; TownScene.prototype.create = function () { _cr.apply(this, arguments);
  this.add.tileSprite(-1792, -1280, MW * TILE + 3584, MH * TILE + 2560, 'kpforest').setOrigin(0).setDepth(-5);
}; }
{ const _up = TownScene.prototype.updateProps; TownScene.prototype.updateProps = function () { _up.apply(this, arguments);
  if (this.night > .1) [...(typeof streetG !== 'undefined' ? streetG.map(o => o && o.box) : []), ...moDrawn, ...heroGfx.map(o => o && o.box)].forEach(box => { if (box && box.visible) this.addLight(box.x - 6, box.y - 16, 46, [255, 196, 120], .7 * this.night); }); }; }
// something you have built takes the plot: the little shop there steps aside
setInterval(() => { try { if (typeof OS === 'undefined') return; const built = Object.values(OS).filter(i => i && i.visible);
  [...streetG.map(o => o && o.box), ...moDrawn].forEach(box => { if (!box) return; const covered = built.some(i => i.x < box.x + 30 && i.x + i.width > box.x - 30 && i.y < box.y + 4 && i.y + i.height > box.y - 56); box.setVisible(!covered); }); } catch (e) { } }, 900);
window.PACK = 1;
