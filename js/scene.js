// ---------- Phaser scenes: rendering the town ----------
const FONT = '"Pixelify Sans", "Courier New", monospace';
const WW = MW * TILE, WH = MH * TILE;
function mkText(sc, str, size, color, stroke, bold) {
  const t = sc.add.text(0, 0, str, { fontFamily: FONT, fontSize: size + 'px', color: color || '#fff', stroke: stroke || '#1a1424', strokeThickness: stroke === false ? 0 : 3, fontStyle: bold ? 'bold' : 'normal', resolution: 2 });
  t.setOrigin(.5, 1); t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR); return t;
}
const lerp = (a, b, k) => a + (b - a) * k;
const AMB = [[0, [46, 56, 112]], [5, [58, 66, 124]], [6, [150, 122, 156]], [7, [255, 205, 175]], [8.5, [255, 238, 218]], [10, [255, 255, 252]], [16, [255, 252, 244]], [17.5, [255, 228, 186]], [18.5, [255, 192, 134]], [19.5, [176, 124, 150]], [20.5, [84, 90, 144]], [24, [46, 56, 112]]];
function ambient(min) {
  const h = (min % 1440) / 60; let i = 0; while (i < AMB.length - 2 && AMB[i + 1][0] <= h) i++;
  const [h0, c0] = AMB[i], [h1, c1] = AMB[i + 1], k = clamp((h - h0) / (h1 - h0), 0, 1), s = k * k * (3 - 2 * k);
  return c0.map((v, j) => lerp(v, c1[j], s));
}

class Bubble {
  constructor(sc, kind) {
    this.sc = sc; this.kind = kind; this.c = sc.add.container(0, 0).setDepth(22000).setVisible(false);
    this.g = sc.add.graphics(); this.tx = sc.add.text(0, 0, '', { fontFamily: FONT, fontSize: '9px', color: kind === 'thought' ? '#4a5878' : '#2a2030', align: 'center', resolution: 2, fontStyle: kind === 'thought' ? 'italic' : 'normal' }).setOrigin(.5, 0);
    this.tx.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.c.add([this.g, this.tx]); this.curId = -1; this.t0 = 0; this.lines = []; this.full = '';
  }
  set(b, text, now) {
    if (!b) { this.c.setVisible(false); this.curId = -1; return false; }
    if (b.id !== this.curId || this.text !== text) {
      const fresh = b.id !== this.curId; this.curId = b.id; this.text = text;
      this.tx.setWordWrapWidth(118, true); this.tx.setText(text); this.lines = this.tx.getWrappedText(); this.full = this.lines.join('\n'); this.tx.setWordWrapWidth(0); this.tx.setText(this.full);
      const w = Math.max(18, this.tx.width + 12), h = this.tx.height + 8; this.w = w; this.h = h; this.tx.setPosition(0, -h - 3);
      const g = this.g; g.clear();
      if (this.kind === 'speech') {
        g.fillStyle(0x2a2030, .9).fillRoundedRect(-w / 2 - 1, -h - 8, w + 2, h + 2, 5);
        g.fillStyle(0xfffdf6, 1).fillRoundedRect(-w / 2, -h - 7, w, h, 4);
        g.fillStyle(0x2a2030, .9).fillTriangle(-4, -7, 4, -7, 0, -1); g.fillStyle(0xfffdf6, 1).fillTriangle(-3, -7, 3, -7, 0, -3);
      } else {
        g.fillStyle(0xdfe8f8, .88).fillRoundedRect(-w / 2, -h - 8, w, h, h / 2.2); g.lineStyle(1, 0x8da0c8, .8).strokeRoundedRect(-w / 2, -h - 8, w, h, h / 2.2);
        g.fillStyle(0xdfe8f8, .88).fillCircle(-3, -4, 3).fillCircle(0, 0, 1.8); g.lineStyle(1, 0x8da0c8, .8).strokeCircle(-3, -4, 3);
      }
      if (fresh) { this.t0 = now; this.c.setScale(.3); this.sc.tweens.add({ targets: this.c, scale: 1, duration: 180, ease: 'Back.Out' }); }
      this.c.setVisible(true);
    }
    const n = Math.min(this.full.length, Math.floor((now - this.t0) / 1000 * (SIM.speed >= 4 ? 120 : 46)));
    const shown = this.full.slice(0, n); if (this.tx.text !== shown) { this.tx.setText(shown); }
    return true;
  }
}

class TownScene extends Phaser.Scene {
  constructor() { super('town'); this.views = {}; this.parts = []; this.shownBoard = 0; this.zoomTarget = 1; this.insets = { l: 0, r: 0, t: 46, b: 0 }; this.pips = []; this.dir = { on: true, until: 0, cur: null, caption: '' }; this.t = 0; this.birds = []; this.flyers = []; }
  create() {
    this.grid = buildGrid(); registerArt(this, this.grid); initNav(this.grid); initSim();
    const cam = this.cameras.main; cam.roundPixels = true; cam.setBackgroundColor('#33523a');
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(0);
    this.buildBuildings(); this.buildProps(); this.buildAgents(); this.buildAmbient();
    this.buildLighting();
    this.setupInput(); this.applyViewport(); this.fit(true);
    this.scene.launch('overlay');
    this.scale.on('resize', () => { this.applyViewport(); });
    window.TOWN = this; if (window.UI) window.UI.init(this);
  }

  // ----- world construction -----
  buildBuildings() {
    this.bviews = {};
    BLIST.forEach(b => {
      const x = b.x * TILE, y = b.y * TILE, s = b.facing === 's';
      const interior = this.add.image(x, y, 'int_' + b.id).setOrigin(0).setDepth(2);
      const facY = s ? y + (b.h - 1) * TILE : y;
      const fac = this.add.image(x, facY, 'fac_' + b.id).setOrigin(0).setDepth(facY + .2);
      const roofY = s ? y : y + TILE;
      const roofDepth = s ? facY + .1 : y + b.h * TILE - .5;
      const roof = this.add.image(x, roofY, 'roof_' + b.id).setOrigin(0).setDepth(roofDepth);
      const v = { b, interior, fac, roof, rv: 1, glow: [], dyn: [] };
      {
        this.add.image((b.x + b.door - 1) * TILE, facY + 4, 'awn_' + b.id).setOrigin(0).setDepth(9000);
        v.sign = mkText(this, b.sign, 9, '#ffffff', '#1a2030', true); v.sign.setPosition((b.x + b.door + .5) * TILE, facY + 2).setDepth(9001);
        v.signGlow = this.add.image(v.sign.x, v.sign.y - 5, 'glow').setScale(.9, .45).setDepth(9000).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setTint(0x9ad8ff);
      }
      // window light positions (world), matching the facade windows
      v.windows = []; { const dl = b.door * 16, w16 = b.w * 16; const add = wx => v.windows.push({ x: x + (wx + 11) * S, y: facY + 16 }); for (let wx = 6; wx + 22 < dl - 4; wx += 27) add(wx); for (let wx = dl + 24; wx + 22 < w16 - 4; wx += 27) add(wx); }
      v.door = { x: x + (b.door * 16 + 8) * S, y: facY + (s ? 20 : 12) };
      v.center = { x: x + b.w * TILE / 2, y: y + b.h * TILE / 2 };
      v.chim = { x: x + (b.w * 16 - 22) * S, y: roofY + (s ? 8 * S : (b.h - 1) * 32 - 24 * S) };
      this.bviews[b.id] = v;
    });
  }
  sorted(img, y) { img.setDepth(y); return img; }
  buildProps() {
    this.trees = []; this.lampV = [];
    TREES.forEach(([tx, ty, v], i) => {
      const x = tx * TILE + 16, y = ty * TILE + 30;
      const sh = this.add.image(x + 8, y - 2, 'shadow').setScale(1.1, .45).setDepth(3).setAlpha(.55);
      const t = this.add.image(x, y, 'tree' + v).setOrigin(.5, .97).setDepth(y); t.ph = i * 1.7; this.trees.push(t); t.sh = sh;
    });
    SIM.lamps.forEach((l, i) => {
      const x = l.tx * TILE + 16, y = l.ty * TILE + 30;
      this.add.image(x, y, 'shadow').setScale(.4, .18).setDepth(3).setAlpha(.5);
      const img = this.add.image(x, y, 'lamp').setOrigin(.5, .98).setDepth(y);
      this.lampV.push({ l, img, x, y: y - 44, wasBroken: l.broken, flick: Math.random() * 10 });
    });
    BENCHES.forEach(b => { this.add.image(b.tx * TILE + 16, b.ty * TILE + 22, 'bench').setOrigin(.5, .9).setDepth(b.ty * TILE + 18); });
    // cars: slide in/out as their owners arrive and leave
    this.mkCar = c => { const x = c.tx * TILE + 16, y = c.ty * TILE + 16; const sh = this.add.image(x + 3, y + 12, 'shadow').setScale(.55, .3).setDepth(3).setAlpha(.5); const im = this.add.image(x, y, 'car' + (c.col % CAR_COLS.length)).setScale(.72).setDepth(c.ty * TILE + 30); return { c, im, sh, x, y, vis: c.owner ? (SIM.byId[c.owner].offsite ? 0 : 1) : 1 }; }; this.cars = SIM.cars.map(this.mkCar);
    // road name
    const rt = mkText(this, 'H I G H   S T R E E T', 11, '#e8e4d0', false, true); rt.setOrigin(.5, .5).setPosition(25 * TILE + 16, 5 * TILE + 16).setRotation(-Math.PI / 2).setAlpha(.5).setDepth(2);
    this.add.image(BOARD.tx * TILE + 16, BOARD.ty * TILE + 32, 'board').setOrigin(.5, 1).setDepth(BOARD.ty * TILE + 28);
    this.noteSprites = [];
    // puddles
    this.puddles = [[6, 11.4], [14, 12.2], [22, 10.6], [30, 11.8], [11, 13.3], [34, 9.2], [24, 12.4], [3, 12.4], [37, 11.3]].map(([x, y]) => this.add.image(x * TILE, y * TILE, 'puddle').setDepth(1).setAlpha(0).setScale(.7 + Math.random() * .5, .8));
    this.puddleK = 0;
    this.lightsOut = [];
  }
  buildAgents() { SIM.agents.forEach(a => { this.views[a.id] = new AgentView(this, a); }); this.cat = new CatView(this); }
  buildAmbient() {
    this.clouds = []; for (let i = 0; i < 5; i++) { const c = this.add.image(rnd(0, WW), rnd(0, WH), 'cloud').setDepth(19900).setAlpha(.1).setScale(rnd(3, 6), rnd(1.6, 3)).setScrollFactor(1.08); c.sp = rnd(6, 14); this.clouds.push(c); }
    this.nextBird = 12; this.smokeT = 0;
  }
  buildLighting() {
    this.lightRT = this.add.renderTexture(0, 0, WW, WH).setOrigin(0).setDepth(20000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.lightImg = new Phaser.GameObjects.Image(this, 0, 0, 'glow'); this.lightImg.setBlendMode(Phaser.BlendModes.ADD);
    this.lightList = [];
  }
  addLight(x, y, r, color, a) { this.lightList.push([x, y, r, color, a]); }

  // ----- input / camera -----
  setupInput() {
    const cam = this.cameras.main; this.drag = null;
    this.input.on('pointerdown', p => { this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false, over: p.event && p.event.target !== this.game.canvas }; });
    this.input.addPointer(1);
    this.input.on('pointermove', p => { const p1 = this.input.pointer1, p2 = this.input.pointer2; if (p1 && p2 && p1.isDown && p2.isDown) { const d = Math.hypot(p1.x - p2.x, p1.y - p2.y); if (this.pinch0) this.zoomTarget = clamp(this.zoomTarget * d / this.pinch0, this.fitZ() * .98, 4); this.pinch0 = d; if (this.drag) this.drag.moved = true; SIM.followId = null; this.dir.until = this.time.now + 30000; return; } this.pinch0 = 0; if (!this.drag || !p.isDown) return; const dx = p.x - this.drag.x, dy = p.y - this.drag.y; if (Math.hypot(dx, dy) > (document.body.classList.contains('m') ? 12 : 5)) this.drag.moved = true; if (this.drag.moved) { cam.scrollX = this.drag.sx - dx / cam.zoom; cam.scrollY = this.drag.sy - dy / cam.zoom; this.camGoal = null; SIM.followId = null; this.dir.until = this.time.now + 30000; window.UI && UI.followChanged(); } });
    this.input.on('pointerup', p => { this.pinch0 = 0; if (!this.drag) return; if (!this.drag.moved) this.clickWorld(p); this.drag = null; });
    this.input.on('wheel', (p, o, dx, dy) => { const z0 = this.zoomTarget, z1 = clamp(z0 * (dy > 0 ? .88 : 1.14), this.fitZ() * .98, 4); this.zoomTarget = z1; if (dy < 0) { const wx = p.worldX, wy = p.worldY; this.camGoal = { x: wx - (p.x - cam.width / 2) / z1, y: wy - (p.y - cam.height / 2) / z1 }; SIM.followId = null; this.dir.until = this.time.now + 30000; } });
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown', e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; window.UI && UI.key(e); });
  }
  clickWorld(p) {
    const cam = this.cameras.main, w = cam.getWorldPoint(p.x, p.y); let best = null, bd = document.body.classList.contains('m') ? 52 : 30;
    SIM.agents.forEach(a => { const v = this.vs(a); if (v.off) return; const d = Math.hypot(v.x - w.x, v.y - 22 - w.y); if (d < bd) { bd = d; best = a; } });
    if (best) UI.select(best.id); else UI.select(null);
  }
  fitZ() { const c = this.cameras.main, a = c.width / WW, b = c.height / WH; return Math.max(.6, document.body.classList.contains("m") ? Math.max(a, b) : Math.min(a, b)); }
  applyViewport() {
    const W = this.scale.width, H = this.scale.height, i = this.insets, cam = this.cameras.main;
    cam.setViewport(i.l, i.t, Math.max(100, W - i.l - i.r), Math.max(100, H - i.t - i.b));
    if (this.zoomTarget < this.fitZ()) this.zoomTarget = this.fitZ();
    this.layoutPips();
  }
  setInsets(l, r, t, b) { this.insets = { l, r, t, b }; this.applyViewport(); }
  fit(now) { this.zoomTarget = this.fitZ(); SIM.followId = null; if (now) { this.cameras.main.setZoom(this.zoomTarget); } this.cameras.main.centerOn(WW / 2, WH / 2); window.UI && UI.followChanged(); }
  jumpTo(x, y, zoom) { this.dir.until = this.time.now + 7000; this.camGoal = { x, y }; if (zoom) this.zoomTarget = Math.max(this.zoomTarget, zoom); }
  focus(id, follow) { const a = SIM.byId[id]; if (!a) return; SIM.followId = follow ? id : null; const v = this.vs(a); this.jumpTo(v.x, v.y - 20, Math.max(this.zoomTarget, 2)); }

  // ----- picture in picture -----
  togglePip(id) {
    const i = this.pips.findIndex(p => p.id === id);
    if (i >= 0) { this.cameras.remove(this.pips[i].cam); this.pips.splice(i, 1); } else {
      if (this.pips.length >= 3) { this.cameras.remove(this.pips[0].cam); this.pips.shift(); }
      const cam = this.cameras.add(0, 0, 160, 100); cam.setZoom(1.5); cam.roundPixels = true; this.pips.push({ id, cam });
    }
    this.layoutPips(); window.UI && UI.pipsChanged();
  }
  pipRects() { const m = this.cameras.main, W = this.scale.width; return this.pips.map((p, i) => ({ id: p.id, x: m.x + m.width - 168, y: m.y + 8 + i * 108, w: 160, h: 100 })); }
  layoutPips() { const r = this.pipRects(); this.pips.forEach((p, i) => { p.cam.setViewport(r[i].x, r[i].y, r[i].w, r[i].h); }); }

  // ----- view state (live or replay) -----
  vs(a) {
    const rp = SIM.replay;
    if (rp) { const s = rp.snapA, t = rp.k; const A = s.a[a.id] || { x: a.pos.x, y: a.pos.y, dir: 'd', anim: 'stand', off: true }, B = (rp.snapB || s).a[a.id] || A; return { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), dir: A.dir, anim: A.anim, moving: A.moving, label: A.label, bubble: A.bubble, locB: A.locB, sleeping: A.sleeping, holding: A.holding, thought: null, mood: moodName(a), replay: true, off: !!A.off }; }
    return { x: a.pos.x, y: a.pos.y, dir: a.dir, anim: a.anim, moving: a.v > 4 && a.path.length > 0, label: taskLabel(a), bubble: a.bubble, locB: a.locB, sleeping: a.sleeping, holding: a.holding, thought: a.thought, mood: moodName(a), off: a.offsite || a.hidden };
  }
  syncRoster() {
    SIM.agents.forEach(a => { if (!this.views[a.id]) this.views[a.id] = new AgentView(this, a); });
    Object.keys(this.views).forEach(id => { if (!SIM.agents.some(a => a.id === id)) { this.views[id].destroy(); delete this.views[id]; } });
    while (this.cars.length < SIM.cars.length) this.cars.push(this.mkCar(SIM.cars[this.cars.length]));
  }
  viewMin() { const rp = SIM.replay; return rp ? lerp(rp.snapA.min, (rp.snapB || rp.snapA).min, rp.k) : SIM.min; }

  // ----- main loop -----
  update(time, delta) {
    const dt = Math.min(delta / 1000, .1); this.t += dt; const cam = this.cameras.main;
    updateSim(dt); if (SIM.replay) UI.replayTick(dt);
    // consume fx
    const fx = SIM.fx; SIM.fx = []; fx.forEach(f => this.handleFx(f));
    const vm = this.viewMin();
    // camera
    this.updateDirector(time);
    const sel = SIM.followId && SIM.byId[SIM.followId]; if (sel) { const v = this.vs(sel); this.camGoal = { x: v.x, y: v.y - 20 }; }
    cam.setZoom(lerp(cam.zoom, this.zoomTarget, 1 - Math.pow(.0005, dt)));
    if (this.camGoal) { const k = 1 - Math.pow(sel ? .0009 : .12, dt); const mp = cam.midPoint; cam.centerOn(lerp(mp.x, this.camGoal.x, k), lerp(mp.y, this.camGoal.y, k)); if (!sel && Math.hypot(mp.x - this.camGoal.x, mp.y - this.camGoal.y) < 1.5) this.camGoal = null; }
    const sp = 380 * dt / cam.zoom, K = this.keys; let kx = (K.D.isDown || K.RIGHT.isDown) - (K.A.isDown || K.LEFT.isDown), ky = (K.S.isDown || K.DOWN.isDown) - (K.W.isDown || K.UP.isDown);
    if (kx || ky) { cam.scrollX += kx * sp; cam.scrollY += ky * sp; this.camGoal = null; SIM.followId = null; this.dir.until = time + 30000; }
    { const z = cam.zoom, vw = cam.width / z, vh = cam.height / z, mp = cam.midPoint, mob = document.body.classList.contains('m'), PL = mob ? 0 : ((document.getElementById('left') || {}).offsetWidth || 0), PR = mob ? 0 : 56, PT = 46, PB = mob ? 0 : 40;
      const minX = vw / 2 - PL / z, maxX = WW - vw / 2 + PR / z, minY = vh / 2 - PT / z, maxY = WH - vh / 2 + PB / z;
      cam.centerOn(minX > maxX ? (minX + maxX) / 2 : clamp(mp.x, minX, maxX), minY > maxY ? (minY + maxY) / 2 : clamp(mp.y, minY, maxY)); }
    this.pips.forEach(p => { const a = SIM.byId[p.id]; const v = this.vs(a); p.cam.centerOn(v.x, v.y - 20); });
    // lighting & grading
    this.updateLighting(vm, dt);
    // agents
    this.syncRoster(); Object.values(this.views).forEach(v => v.update(time, dt));
    this.cat.update(dt);
    this.updateBuildings(vm, dt); this.updateProps(vm, dt); this.updateAmbient(vm, dt);
    this.updateLinks(); this.updateParts(dt);
    if (window.UI) UI.frame(dt);
  }

  updateBuildings(vm, dt) {
    const night = this.night;
    Object.values(this.bviews).forEach(v => {
      const b = v.b; let reveal = false;
      SIM.agents.forEach(a => {
        const s = this.vs(a); if (s.off) return; const tx = Math.floor(s.x / TILE), ty = Math.floor((s.y - 8) / TILE);
        if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) reveal = true;
        else if (!s.replay && a.task && a.task.bid === b.id && a.task.phase === 'go') { const d = doorOutside(b); if (Math.abs(tx - d.tx) + Math.abs(ty - d.ty) <= 2) reveal = true; }
      });
      v.rv = lerp(v.rv, reveal ? 0 : 1, 1 - Math.pow(.002, dt)); v.roof.setAlpha(v.rv); v.roof.setVisible(v.rv > .02);
      v.fac.setAlpha(1);
      if (v.sign) { const fl = night > .25 ? (Math.sin(vm * 1.9 + b.x) > -.93 && Math.random() > .015 ? 1 : .35) : 0; v.sign.setAlpha(night > .25 ? .5 + fl * .5 : 1); v.signGlow.setAlpha(night * fl * .55); }
    });
    // notice board notes
    if (this.shownBoard !== SIM.board.length) {
      this.noteSprites.forEach(n => n.destroy()); this.noteSprites = [];
      SIM.board.slice(-6).forEach((n, i) => { const s = this.add.image(BOARD.tx * TILE + 16 - 18 + (i % 3) * 13 + Math.sin(i) * 2, BOARD.ty * TILE + 32 - 52 + Math.floor(i / 3) * 14, 'note' + (n.c || 0)).setDepth(BOARD.ty * TILE + 29).setOrigin(0).setScale(1.1).setAngle((i * 37 % 9) - 4); this.noteSprites.push(s); });
      this.shownBoard = SIM.board.length;
    }
  }
  updateProps(vm, dt) {
    const wind = SIM.weather.wind;
    this.trees.forEach(t => { t.setAngle(Math.sin(this.t * 1.4 + t.ph) * (.7 + wind * 1.7)); t.sh.setAngle(0); });
    this.cars.forEach(c => { const o = c.c.owner && SIM.byId[c.c.owner]; const tgt = o && o.offsite && !SIM.replay ? 0 : 1; c.vis = lerp(c.vis, tgt, 1 - Math.pow(.05, dt)); const off = (1 - c.vis) * 46; c.im.setPosition(c.x, c.y + off).setAlpha(c.vis).setVisible(c.vis > .02); c.sh.setPosition(c.x + 3, c.y + 12 + off).setAlpha(.5 * c.vis).setVisible(c.vis > .02); });
    const rain = SIM.weather.rain; this.puddleK = clamp(this.puddleK + (rain ? dt * .25 : -dt * .015), 0, 1);
    this.puddles.forEach((p, i) => p.setAlpha(this.puddleK * (.5 + (i % 3) * .1)));
    this.lampV.forEach(L => {
      if (L.wasBroken && !L.l.broken) { for (let i = 0; i < 6; i++) this.spawnPart('spark', L.x + rnd(-6, 6), L.y + rnd(-6, 6), rnd(-20, 20), rnd(-40, -10), .6, .8, 21000); }
      L.wasBroken = L.l.broken;
      const on = this.night > .15; L.flick += dt;
      let k = on ? 1 : 0; if (L.l.broken) k = on ? (Math.sin(L.flick * 23) * Math.sin(L.flick * 7.3) > .55 ? .9 : .05) : (Math.random() < .02 ? .4 : 0);
      L.k = k; if (k > .05) this.addLight(L.x, L.y + 6, 120, [255, 214, 140], k * .95);
      if (L.l.broken && !on && false) { }
    });
  }
  updateAmbient(vm, dt) {
    this.clouds.forEach(c => { c.x += c.sp * dt * (1 + SIM.weather.wind * .6); if (c.x > WW + 400) c.x = -400; c.setAlpha(SIM.weather.rain ? .22 : .1 * (1 - this.night * .6)); });
    // birds
    this.nextBird -= dt; const h = (vm % 1440) / 60;
    if (this.nextBird < 0) { this.nextBird = rnd(18, 40); if (h > 6 && h < 19 && !SIM.weather.rain) { const y = rnd(80, WH - 80), n = 2 + ((Math.random() * 3) | 0), dir = Math.random() < .5 ? 1 : -1; for (let i = 0; i < n; i++) this.birds.push({ x: dir > 0 ? -40 - i * 22 : WW + 40 + i * 22, y: y + i * 9 * (i % 2 ? 1 : -1), dir, v: rnd(55, 75), ph: Math.random() * 6, img: this.add.sprite(0, 0, 'bird', 'b0').setDepth(19800).setOrigin(.5), sh: this.add.image(0, 0, 'shadow').setDepth(3).setScale(.3, .12).setAlpha(.4) }); } }
    this.birds = this.birds.filter(b => { b.x += b.dir * b.v * dt; b.img.setPosition(b.x, b.y - 40 + Math.sin(this.t * 4 + b.ph) * 3).setFrame(Math.floor(this.t * 8 + b.ph) % 2 ? 'b1' : 'b0').setFlipX(b.dir < 0); b.sh.setPosition(b.x + 6, b.y + 4); const out = b.dir > 0 ? b.x > WW + 60 : b.x < -60; if (out) { b.img.destroy(); b.sh.destroy(); } return !out; });
    // rooftop AC steam
    this.smokeT -= dt; if (this.smokeT < 0) {
      this.smokeT = .8;
      Object.values(this.bviews).forEach(v => { if (v.rv > .5 && h > 7 && h < 19 && Math.random() < .5) this.spawnPart('puff', v.center.x + rnd(-3, 3), v.b.facing === 's' ? v.b.y * TILE + (v.b.h - 1) * 16 - 6 : v.b.y * TILE + TILE + (v.b.h - 1) * 16 - 6, rnd(-2, 4), rnd(-12, -7), 1.6, .8, 19500, .35); });
    }
  }
  updateLighting(vm, dt) {
    let amb = ambient(vm); if (SIM.weather.rain) amb = [amb[0] * .8, amb[1] * .84, amb[2] * .92];
    const avg = (amb[0] + amb[1] + amb[2]) / 3; this.night = clamp((235 - avg) / 150, 0, 1);
    const rt = this.lightRT; rt.fill(((amb[0] | 0) << 16) | ((amb[1] | 0) << 8) | (amb[2] | 0), 1);
    // gather lights
    if (this.night > .08) {
      Object.values(this.bviews).forEach(v => {
        const occupied = SIM.agents.some(a => !a.offsite && a.locB === v.b.id);
        const lit = occupied || vm % 1440 < 1230;
        v.windows.forEach(w => { if (lit) this.addLight(w.x, w.y + 24, 70, [255, 200, 120], .9 * this.night); });
        this.addLight(v.door.x, v.door.y + 16, 56, [255, 224, 160], .55 * this.night);
        if (v.rv < .6 && lit) this.addLight(v.center.x, v.center.y, 150, [255, 214, 150], .8 * this.night);
        if (v.sign) this.addLight(v.sign.x, v.sign.y, 60, [255, 190, 110], .35 * this.night);
      });
    }
    const fmt = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
    this.lightList.forEach(([x, y, r, c, a]) => { const im = this.lightImg; im.setScale(r / 64 * 2 / 2).setTint(fmt(c.map(v => v | 0))).setAlpha(a); rt.draw(im, x, y); });
    this.lightList.length = 0;
    // time grading for PiP/overlay
    this.ambient = amb;
  }
  updateLinks() {
    if (!this.linkG) this.linkG = this.add.graphics().setDepth(21500);
    const g = this.linkG; g.clear(); if (SIM.replay) return;
    SIM.links.forEach(l => {
      const A = SIM.byId[l.a]; const B = SIM.byId[l.b]; let bx, by;
      if (B && !B.offsite) { bx = B.pos.x; by = B.pos.y - 24; } else return;
      const ax = A.pos.x, ay = A.pos.y - 24; const len = Math.hypot(bx - ax, by - ay); if (len < 6) return;
      const col = l.kind === 'chat' ? 0xffffff : l.kind === 'watch' ? 0xb05aff : (A.task && A.task.cat === 'conflict') ? 0xff6a5a : 0xffd070;
      g.lineStyle(1.6, col, l.kind === 'chat' ? .55 : .8);
      const dash = 6, gap = 5, off = (this.t * 22) % (dash + gap); const ux = (bx - ax) / len, uy = (by - ay) / len;
      for (let d = -off; d < len; d += dash + gap) { const s = Math.max(0, d), e = Math.min(len, d + dash); if (e > s) g.lineBetween(ax + ux * s, ay + uy * s, ax + ux * e, ay + uy * e); }
    });
  }

  // ----- particles -----
  spawnPart(kind, x, y, vx, vy, life, grow, depth, alpha) {
    const key = kind === 'smoke' ? 'smoke' : kind === 'puff' ? 'puff' : kind === 'spark' ? 'spark' : 'dust';
    const s = this.add.image(x, y, key).setDepth(depth || 3.2); s.setAlpha(alpha || 1);
    if (kind === 'smoke' || kind === 'puff') s.setScale(.5);
    this.parts.push({ s, vx, vy, life, age: 0, grow: grow || 0, a0: alpha || 1, kind });
  }
  updateParts(dt) {
    this.parts = this.parts.filter(p => {
      p.age += dt; const k = p.age / p.life; if (k >= 1) { p.s.destroy(); return false; }
      p.s.x += p.vx * dt; p.s.y += p.vy * dt; if (p.kind === 'smoke' || p.kind === 'puff') { p.s.setScale(.5 + k * p.grow); p.vx += SIM.weather.wind * 4 * dt; } else if (p.kind === 'dust') { p.s.setScale(.6 + k * 1.1); } else if (p.kind === 'spark') p.vy += 60 * dt;
      p.s.setAlpha(p.a0 * (1 - k) * (k < .1 ? k * 10 : 1)); return true;
    });
  }
  popIcon(key, x, y, rise) {
    const im = this.add.image(x, y, key).setDepth(22500).setScale(.2); this.tweens.add({ targets: im, scale: 1.05, duration: 160, ease: 'Back.Out' });
    this.tweens.add({ targets: im, y: y - (rise || 22), alpha: 0, delay: 550, duration: 700, ease: 'Sine.In', onComplete: () => im.destroy() });
  }
  handleFx(f) {
    if (f.type === 'dust') { if (SIM.replay) return; this.spawnPart('dust', f.x + rnd(-3, 3), f.y - 1, rnd(-6, 6), -4, .45, 1, 3.2, .7); }
    else if (f.type === 'emote') { const a = SIM.byId[f.id], v = this.vs(a); const key = 'em_' + f.kind; if (this.textures.exists(key)) this.popIcon(key, v.x + rnd(-6, 8), v.y - 76); }
    else if (f.type === 'coin') { this.popIcon('em_coin', f.x, f.y, 18); }
    else if (f.type === 'spark') { for (let i = 0; i < 4; i++) this.spawnPart('spark', f.x, f.y, rnd(-40, 40), rnd(-60, -10), .5, 0, 21000); this.popIcon('em_zap', f.x, f.y - 6, 10); }
    else if (f.type === 'item') {
      const im = this.add.image(f.from.x, f.from.y, 'it_' + f.kind).setDepth(22400).setScale(1.2); const to = SIM.byId[f.who];
      this.tweens.addCounter({ from: 0, to: 1, duration: 600, ease: 'Sine.InOut', onUpdate: tw => { const k = tw.getValue(); const tx = to ? to.pos.x : f.to.x, ty = (to ? to.pos.y : f.to.y) - 18; im.x = lerp(f.from.x, tx, k); im.y = lerp(f.from.y, ty, k) - Math.sin(k * Math.PI) * 16; }, onComplete: () => im.destroy() });
    }
    else if (f.type === 'event') { UI.onEvent(f.ev); }
    else if (f.type === 'diary') { UI.refreshDiaries(); }
  }

  // ----- director -----
  updateDirector(time) {
    const d = this.dir; d.caption = '';
    if (!UI.directorOn || SIM.followId || SIM.replay) { d.cur = null; return; }
    if (time < d.until) return;
    if (time - (d.last || 0) < 700) return; d.last = time;
    let best = null, bs = -1; SIM.agents.forEach(a => { const s = interestOf(a) + (a === d.cur ? 1.5 : 0) + Math.random() * .2; a.interest = s; if (s > bs) { bs = s; best = a; } });
    if (!best) return;
    if (best !== d.cur && (time - (d.switchT || 0) > 25000 || (time - (d.switchT || 0) > 12000 && bs > (d.curScore || 0) + 8))) { d.cur = best; d.switchT = time; d.curScore = bs; const v = this.vs(best); this.camGoal = { x: v.x, y: v.y - 20 }; this.zoomTarget = Math.max(this.zoomTarget, Math.min(2.2, this.fitZ() * 1.5)); }
    if (d.cur) { const a = d.cur; d.curScore = a.interest; const t = a.task; d.caption = (t && t.caption) || `${a.name} is ${taskLabel(a)}`; const v = this.vs(a); if (time - d.switchT > 1200) this.camGoal = { x: v.x, y: v.y - 20 }; }
  }
}

class AgentView {
  constructor(sc, a) {
    this.sc = sc; this.a = a; this.spr = sc.add.sprite(0, 0, 'char_' + a.id, 'stand_d_0').setOrigin(.5, .96);
    this.shadow = sc.add.image(0, 0, 'shadow').setDepth(3).setScale(.5, .24).setAlpha(.75);
    this.ring = sc.add.image(0, 0, 'ring').setDepth(3.1).setScale(.62, .5).setTint(0xffffff);
    this.sel = sc.add.graphics().setDepth(3.2);
    this.hold = sc.add.image(0, 0, 'it_cup').setVisible(false);
    this.name = mkText(sc, a.name + ' · ' + SHORT[a.id], 9, '#ffffff', '#1a1424', true).setDepth(21000);
    this.lab = mkText(sc, '', 7, '#ffe9b8', '#1a1424').setDepth(21000);
    this.sp = new Bubble(sc, 'speech'); this.th = new Bubble(sc, 'thought');
    this.sq = 0; this.wasMoving = false; this.zT = 0; this.ft = Math.random() * 3;
  }
  destroy() { [this.spr, this.shadow, this.ring, this.sel, this.hold, this.name, this.lab, this.sp.c, this.th.c].forEach(o => o && o.destroy()); }
  frameFor(v, dt) {
    const dir = v.dir; let anim = v.anim;
    if (v.moving) { this.ft += dt * (this.a.task && this.a.task.fast ? 12 : 8); return `walk_${dir}_${Math.floor(this.ft) % 4}`; }
    this.ft += dt * 3.5;
    if (anim === 'walk') anim = 'stand';
    if (anim === 'work' || anim === 'sweep') return `${anim}_${dir}_${Math.floor(this.ft) % 2}`;
    if (anim === 'sit' || anim === 'read') return `${anim}_${dir}_0`;
    return `stand_${dir}_0`;
  }
  update(time, dt) {
    const a = this.a, sc = this.sc, v = sc.vs(a), now = performance.now();
    const sleeping = v.sleeping || v.anim === 'sleep';
    if (v.off) { [this.spr, this.shadow, this.ring, this.hold, this.name, this.lab].forEach(o => o.setVisible(false)); this.sel.clear(); this.sp.set(null); this.th.set(null); return; }
    this.spr.setVisible(true);
    const x = v.x, y = v.y;
    let fy = y, fx = x, depth = y + 10;
    if (sleeping) { this.spr.setFrame('sleep_d_0'); this.spr.setOrigin(.5, 0); fy = Math.floor((y - 8) / TILE) * TILE + 4; this.spr.setPosition(x, fy); depth = fy + 28; this.spr.setScale(1); }
    else {
      this.spr.setOrigin(.5, .96); this.spr.setFrame(this.frameFor(v, dt));
      const sitting = v.anim === 'sit' || v.anim === 'read'; if (sitting) { fy = y + 5; depth = y + 14; }
      // squash & stretch
      if (v.moving !== this.wasMoving) { this.sq = 1; this.wasMoving = v.moving; } this.sq = Math.max(0, this.sq - dt * 5);
      const sqk = Math.sin(this.sq * Math.PI) * .12; this.spr.setScale(1 + sqk * (v.moving ? -.5 : .8), 1 - sqk * (v.moving ? -.8 : 1));
      this.spr.setPosition(fx, fy);
    }
    this.spr.setDepth(depth);
    // inside building roof fade is handled elsewhere; shadows & ring
    this.shadow.setPosition(x, y - 1).setVisible(!sleeping); this.ring.setPosition(x, y - 2);
    const mc = MOOD_COL[v.mood] || '#fff'; this.ring.setTint(parseInt(mc.slice(1), 16)).setAlpha(.55 + .22 * Math.sin(sc.t * 3 + a.name.length) ).setVisible(!sleeping);
    // selection
    this.sel.clear(); if (SIM.selected === a.id) { this.sel.lineStyle(1.5, 0xffffff, .9).strokeEllipse(x, y - 1, 30 + Math.sin(sc.t * 5) * 2, 14); }
    // held item
    const hk = v.holding; this.hold.setVisible(!!hk && !sleeping); if (hk) this.hold.setTexture('it_' + hk).setPosition(x + (v.dir === 'l' ? -8 : 8), fy - 16).setDepth(depth + .1).setScale(.9);
    // labels
    const showAll = UI.labelMode === 'all' || (UI.labelMode === 'sel' && (SIM.selected === a.id)); const zoomOk = sc.cameras.main.zoom > (document.body.classList.contains('m') ? .7 : .9);
    const top = sleeping ? fy - 4 : fy - 50;
    const lab = (v.label || '').replace(/\{left\}/g, '?'); const shortLab = lab.length > 38 ? lab.slice(0, 36) + '…' : lab;
    { const nt = a.name + " · " + SHORT[a.id]; if (this._nt !== nt) { this._nt = nt; this.name.setText(nt); } } this.name.setPosition(x, top - 9).setVisible(UI.labelMode !== 'off' && zoomOk).setAlpha(sleeping ? .75 : 1);
    this.lab.setPosition(x, top).setText(shortLab).setVisible(showAll && zoomOk);
    if (!this.lab.visible) { this.name.setPosition(x, top); }
    // bubbles
    const bt = this.bubbleText(a, v), bTop = top - (this.lab.visible ? 18 : 10) - (UI.labelMode === 'off' ? -8 : 0);
    const has = this.sp.set(v.bubble && bt ? v.bubble : null, bt, now); if (has) this.sp.c.setPosition(...this.clampB(this.sp, x, bTop));
    const th = SIM.settings.thoughts && v.thought && !v.bubble && !sleeping ? v.thought : null;
    const has2 = this.th.set(th, th ? th.text : '', now); if (has2) this.th.c.setPosition(...this.clampB(this.th, x - 8, bTop));
    // sleeping zzz
    if (sleeping && !v.replay) { this.zT -= dt; if (this.zT < 0) { this.zT = 2.2; sc.popIcon('em_zzz', x + 8, fy + 8, 26); } }
  }
  clampB(b, x, y) { const wv = this.sc.cameras.main.worldView, w = (b.w || 60) / 2 + 6, h = (b.h || 20) + 14; return [Math.max(wv.x + w, Math.min(wv.right - w, x)), Math.max(wv.y + h, Math.min(wv.bottom - 4, y))]; }
  bubbleText(a, v) {
    const b = v.bubble; if (!b) return null;
    if (b.priv && !SIM.settings.omniscient) {
      const w = SIM.byId[b.with]; const involvedSel = SIM.selected && (SIM.selected === a.id || SIM.selected === b.with) || SIM.followId === a.id || SIM.followId === b.with;
      let near = false; SIM.agents.forEach(o => { if (o !== a && o !== w && !o.sleeping && dist(o, a) < 4.2 * TILE) near = true; });
      if (!involvedSel && !near) return '…';
    }
    return b.text;
  }
}

class CatView {
  constructor(sc) { this.sc = sc; this.spr = sc.add.sprite(0, 0, 'cat', 'sit').setOrigin(.5, .9).setScale(1.1); this.sh = sc.add.image(0, 0, 'shadow').setDepth(3).setScale(.36, .16).setAlpha(.6); this.ft = 0; }
  update(dt) {
    const rp = SIM.replay; const c = rp ? { ...rp.snapA.cat } : SIM.cat; this.ft += dt * 7;
    this.spr.setFrame(c.state === 'walk' ? (Math.floor(this.ft) % 2 ? 'w1' : 'w0') : c.state).setFlipX(c.dir === 'l').setPosition(c.x, c.y + 4).setDepth(c.y + 8); this.sh.setPosition(c.x, c.y + 2);
  }
}

class OverlayScene extends Phaser.Scene {
  constructor() { super('overlay'); this.drops = []; this.k = 0; }
  create() {
    this.g = this.add.graphics().setDepth(10); this.vig = this.add.image(0, 0, 'vig').setOrigin(0).setDepth(5);
    this.buildVig(); this.scale.on('resize', () => this.buildVig());
    for (let i = 0; i < 260; i++) this.drops.push({ x: Math.random(), y: Math.random(), l: rnd(7, 14), v: rnd(.9, 1.6) });
  }
  buildVig() {
    const W = this.scale.width, H = this.scale.height; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); gr.addColorStop(0, 'rgba(10,8,24,0)'); gr.addColorStop(1, 'rgba(10,8,24,.42)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (this.textures.exists('vig')) this.textures.remove('vig'); this.textures.addCanvas('vig', c); this.vig.setTexture('vig');
  }
  update(t, delta) {
    const dt = Math.min(delta / 1000, .1); const rain = SIM.weather.rain && !SIM.replay; this.k = clamp(this.k + (rain ? dt * .5 : -dt * .4), 0, 1);
    const g = this.g; g.clear(); if (this.k <= .01) return; const W = this.scale.width, H = this.scale.height, wind = SIM.weather.wind;
    g.fillStyle(0x20304a, .12 * this.k).fillRect(0, 0, W, H); g.lineStyle(1.5, 0xcfe2ff, .5 * this.k);
    const n = Math.floor(this.drops.length * this.k);
    for (let i = 0; i < n; i++) { const d = this.drops[i]; d.y += d.v * dt * 1.3 * (900 / H); d.x -= wind * dt * .03; if (d.y > 1) { d.y = -.02; d.x = Math.random(); } if (d.x < 0) d.x += 1; const x = d.x * W, y = d.y * H; g.lineBetween(x, y, x - wind * 4, y + d.l); }
  }
}
