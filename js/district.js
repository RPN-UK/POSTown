// ===== The High Street: every shop lives in its own district below the offices, with shoppers and events =====
// Loaded after pack.js, before main.js. Rows below the campus (in tiles):
// 0 verge, 1-3 shops, 4 pavement, 5-6 road, 7 pavement, 8-10 key accounts, 11 pavement.
const HS_Y = MH, HS_PLOTS = 12;
const hsPlot = i => [3 + i * 3, HS_Y + 3], hsHero = i => [4 + i * 6.3, HS_Y + 10];
// move the scoreboard shops, the shops you win and the hero accounts into the district
STREET.length = 0; for (let i = 0; i < HS_PLOTS; i++) STREET.push(hsPlot(i));
for (let i = 0; i < MO_SPOTS.length; i++) MO_SPOTS[i] = hsPlot(i % HS_PLOTS);
HEROES.forEach((h, i) => { h.spot = hsHero(i); });
moSyncShops = function () { moDrawn.forEach(o => o.destroy()); moDrawn = []; };
const hsSc = () => (typeof UI !== 'undefined' && UI.sc && UI.sc.add ? UI.sc : null);
const hsText = (sc, y, bg) => { const t = sc.add.text(0, y, '', { fontFamily: 'Pixelify Sans, monospace', fontSize: '11px', color: '#ffffff', backgroundColor: bg, padding: { x: 4, y: 2 } }).setOrigin(.5, 1); t.setResolution(3); return t; };

// shops are full size here; the ones you have won carry their names
streetPaint = function (o, id) { const sc = hsSc(); if (!sc) return; const mine = id === 'you', key = kpShop(sc, '#' + ownerCol(id).toString(16).padStart(6, '0'), mine, false); o.g.clear(); o.g.fillStyle(0x000000, .2).fillRect(-28, -2, 62, 7); if (!o.img) { o.img = sc.add.image(0, 2, key).setOrigin(.5, 1); o.box.add(o.img); } else o.img.setTexture(key); };
function hsNames() {
  const sc = hsSc(); if (!sc || !SIM.biz) return; const won = moShops().slice().reverse(); let k = 0;
  streetG.forEach(o => { if (!o || !o.box) return; const name = o.id === 'you' && won[k] ? won[k++].n : ''; if (name && !o.tx) { o.tx = hsText(sc, -74, '#0d223e'); o.box.add(o.tx); } if (o.tx) { if (o.tx.text !== name) o.tx.setText(name); o.tx.setVisible(!!name); } });
}
setInterval(() => { try { hsNames(); } catch (e) { console.warn('street names', e); } }, 1600);
{ const chip = document.getElementById('street'); if (chip) chip.onclick = () => { const sc = hsSc(); if (sc) sc.jumpTo(MW * TILE / 2, (HS_Y + 5) * TILE, 1); }; }

// ---------- the ground ----------
function hsGround() {
  const { c, g } = kpC(MW * TILE, 12 * TILE), row = (r, tile, src) => { for (let x = 0; x < MW; x++) kpT(g, typeof tile === 'function' ? tile(x) : tile, x * 32, r * 32, src); };
  for (let r = 0; r < 4; r++) row(r, 28, KPG); for (let r = 8; r < 11; r++) row(r, 28, KPG);
  row(4, 36); row(7, 36); row(11, 36); row(5, x => (x % 13 === 7 ? 434 : 468)); row(6, x => (x % 13 === 7 ? 434 : 468));
  g.fillStyle = '#c9c6dd'; for (let x = 8; x < MW * 32; x += 48) if (Math.floor(x / 32) % 13 !== 7) g.fillRect(x, 6 * 32 - 2, 24, 4);
  for (let x = 1; x < MW; x += 3) kpT(g, 265, x * 32 + 16, 0, KPG);
  for (let x = 1; x < MW - 1; x += 6) { kpT(g, 191, x * 32, 6 * 32 + 16); kpT(g, 164, x * 32, 5 * 32 + 16); }
  return c;
}

// ---------- shoppers and traffic ----------
const HS_BASE = [23, 104, 185, 266, 347, 428], HS_DIR = { left: 0, down: 1, up: 2, right: 3 };
function hsFolkTex(sc, i) {
  const key = 'hsfolk' + i; if (sc.textures.exists(key)) return key; const { c, g } = kpC(128, 96);
  for (let f = 0; f < 3; f++) for (let d = 0; d < 4; d++) kpT(g, HS_BASE[i] + f * 27 + d, d * 32, f * 32);
  const t = sc.textures.addCanvas(key, c); for (let f = 0; f < 3; f++) for (let d = 0; d < 4; d++) t.add(`${d}_${f}`, 0, d * 32, f * 32, 32, 32); return key;
}
const hsFolk = [], hsCars = [];
const hsRnd = (a, b) => a + Math.random() * (b - a);
// shoppers prefer your shops in proportion to how you are doing
function hsChoose(upper) {
  const list = upper ? streetG.map((o, i) => ({ x: o ? o.box.x + 16 : 0, w: o && o.id === 'you' ? 2.4 : 1, i, ev: hsEvent && hsEvent.i === i ? 9 : 0 })) : HEROES.map((h, i) => ({ x: h.spot[0] * TILE + 16 + 26, w: HS()[h.id].won ? 2 : .5, i: -1, ev: 0 }));
  const tot = list.reduce((s, x) => s + x.w + x.ev, 0); let r = Math.random() * tot; return list.find(x => (r -= x.w + x.ev) < 0) || list[0];
}
function hsSpawn(sc, p, anywhere) {
  p.upper = Math.random() < .72; p.walkY = (HS_Y + (p.upper ? 4 : 11)) * TILE + hsRnd(12, 26); p.dir = Math.random() < .5 ? 1 : -1; p.x = anywhere ? hsRnd(0, MW * TILE) : p.dir > 0 ? -20 : MW * TILE + 20; p.y = p.walkY; p.v = hsRnd(26, 44); p.state = 'walk'; p.wait = 0; p.goal = Math.random() < .8 ? hsChoose(p.upper) : null;
}
function hsStep(sc, dt) {
  if (!hsFolk.length) return;
  hsFolk.forEach(p => {
    const door = (HS_Y + (p.upper ? 3 : 10)) * TILE + 26; let face = p.dir > 0 ? 'right' : 'left', moving = true;
    if (p.state === 'walk') { if (p.goal) { const dx = p.goal.x - p.x; if (Math.abs(dx) < 3) p.state = 'in'; else { p.dir = Math.sign(dx); p.x += p.dir * p.v * dt; face = p.dir > 0 ? 'right' : 'left'; } } else p.x += p.dir * p.v * dt; if (p.x < -30 || p.x > MW * TILE + 30) hsSpawn(sc, p); }
    else if (p.state === 'in') { p.y -= p.v * dt; face = 'up'; if (p.y <= door) { p.state = 'shop'; p.wait = hsRnd(1.5, 5); } }
    else if (p.state === 'shop') { p.wait -= dt; moving = false; if (p.wait <= 0) { p.state = 'out'; const o = p.upper && p.goal && p.goal.i >= 0 && streetG[p.goal.i]; if (o && o.id === 'you' && Math.random() < .35) hsCoin(sc, o.box.x + 16, door - 20); } }
    else { p.y += p.v * dt; face = 'down'; if (p.y >= p.walkY) { p.y = p.walkY; p.state = 'walk'; p.goal = null; p.dir = Math.random() < .5 ? 1 : -1; } }
    const f = moving ? [0, 1, 0, 2][Math.floor(sc.time.now / 140 + p.n) % 4] : 0;
    p.img.setPosition(p.x, p.y).setFrame(`${HS_DIR[face]}_${f}`).setDepth(p.y).setVisible(p.state !== 'shop');
  });
  hsCars.forEach(c => { c.x += c.d * c.v * dt; if (c.x > MW * TILE + 80) c.x = -80; if (c.x < -80) c.x = MW * TILE + 80; c.img.setPosition(c.x, c.y); });
}
function hsCoin(sc, x, y) { const c = sc.add.circle(x, y, 5, 0xffd24a).setStrokeStyle(2, 0xb8892f).setDepth(99999); sc.tweens.add({ targets: c, y: y - 34, alpha: 0, duration: 900, onComplete: () => c.destroy() }); }
function hsCarTex(sc, key, filter) { if (sc.textures.exists(key)) return key; const { c, g } = kpC(64, 64); g.filter = filter; [[393, 0, 0], [394, 1, 0], [420, 0, 1], [421, 1, 1]].forEach(([t, x, y]) => kpT(g, t, x * 32, y * 32)); sc.textures.addCanvas(key, c); return key; }

// ---------- events at the shops ----------
let hsEvent = null, hsNext = 25;
const HS_KINDS = {
  sale: { mine: true, t: 'SALE DAY', secs: 40, end: n => { bonusCust(60 / merchants()); return `${n}’s sale day brought 60 new customers.`; } },
  queue: { mine: true, t: 'READER DOWN!', secs: 35, ask: n => ({ title: `${n}: the card reader has frozen`, text: 'A queue is building. Send someone?', yes: 'Send an engineer · £5k', cost: 5, run: () => { kpiAdd('nps', 1.5); bonusCust(25 / merchants()); return 'Fixed in ten minutes. The queue cheers.'; } }), miss: n => { bonusCust(-40 / merchants()); return `${n} waited too long: 40 customers left.`; } },
  open: { mine: false, t: 'GRAND OPENING', secs: 40, ask: (n, o) => ({ title: `${n} is throwing a party`, text: 'Their shop is celebrating. Your rep could make a quiet offer.', yes: 'Send a rep · £8k', cost: 8, run: () => { const c = SIM.comps.find(x => x.id === o.id); if (c && Math.random() < .6) { const got = warShift(c, 80); return `The owner switches. ${got} customers follow.`; } return 'They are loyal. For now.'; } }) },
  music: { mine: false, t: 'LIVE MUSIC', secs: 30 }
};
function hsClear() { if (hsEvent) { hsEvent.box.destroy(); hsEvent = null; } hsNext = hsRnd(40, 75); }
function hsStart(sc) {
  const i = Math.floor(Math.random() * streetG.length), o = streetG[i]; if (!o) return; const mine = o.id === 'you', kinds = Object.entries(HS_KINDS).filter(([, k]) => k.mine === mine), [id, K] = kinds[Math.floor(Math.random() * kinds.length)];
  const g = sc.add.graphics(); for (let x = -48, n = 0; x < 48; x += 12, n++) g.fillStyle([0xff6a7a, 0xffd24a, 0x7be0d0, 0xc98aff][n % 4]).fillTriangle(x, -70, x + 10, -70, x + 5, -58);
  const tx = hsText(sc, -92, K.ask ? '#a8323a' : '#3a2f6a'); tx.setText(`${K.t}${K.ask ? ' · tap' : ''}`);
  const box = sc.add.container(o.box.x, o.box.y, [g, tx]).setDepth(o.box.y + 2); box.setSize(96, 120); box.setInteractive(new Phaser.Geom.Rectangle(0, -48, 96, 120), Phaser.Geom.Rectangle.Contains); box.on('pointerup', () => hsOpen());
  sc.tweens.add({ targets: tx, y: -98, duration: 500, yoyo: true, repeat: -1 }); hsEvent = { id, K, i, o, box, left: K.secs };
}
function hsOpen() {
  const E = hsEvent; if (!E || !E.K.ask || moBusy()) return; const name = E.o.tx && E.o.tx.visible ? E.o.tx.text : (E.o.id === 'you' ? 'One of your shops' : `A ${ownerName(E.o.id)} shop`), A = E.K.ask(name, E.o);
  const M = moment('shop', { sign: (E.o.tx && E.o.tx.text || 'OPEN').toUpperCase().slice(0, 14), c: '#' + ownerCol(E.o.id).toString(16).padStart(6, '0'), look: { top: '#3f8a5a', hair: '#2a1a14' }, phase: 'idle' });
  M.say({ kicker: '🏘 On the High Street', title: A.title, text: A.text, btns: [{ l: A.yes, run: () => { if (SIM.fin.cash < A.cost + 200) return toast('⚠️', 'Not enough cash', '', 'bad'); finOneOff('High Street', A.cost); const r = A.run(); hsClear(); M.say({ kicker: 'What happened', title: A.title, text: r, btns: [{ l: 'Back to the town', run: m => m.close() }] }); } }, { l: 'Leave it', ghost: 1, run: m => m.close() }] });
}
function hsTick(sc, dt) {
  if (window.QA || !SIM.biz || !SIM.biz.teamDone || SIM.paused || stage() < 3 || !streetG.length) return;
  if (hsEvent) { hsEvent.left -= dt; if (hsEvent.left <= 0) { const E = hsEvent, name = E.o.tx && E.o.tx.visible ? E.o.tx.text : 'One of your shops'; const msg = E.K.miss ? E.K.miss(name) : E.K.end ? E.K.end(name) : ''; if (msg) toast('🏘', 'High Street', msg, E.K.miss ? 'bad' : ''); hsClear(); } }
  else if ((hsNext -= dt) <= 0) hsStart(sc);
}

// ---------- wiring ----------
{ const _cr = TownScene.prototype.create; TownScene.prototype.create = function () { _cr.apply(this, arguments);
  if (this.textures.exists('hsground')) this.textures.remove('hsground'); this.textures.addCanvas('hsground', hsGround());
  this.add.image(0, HS_Y * TILE, 'hsground').setOrigin(0).setDepth(1);
  const sign = hsText(this, 0, '#0d223e'); sign.setText('H I G H   S T R E E T'); sign.setPosition(MW * TILE / 2, HS_Y * TILE + 18).setDepth(2);
  hsFolk.length = 0; for (let i = 0; i < 26; i++) { const p = { n: i, img: this.add.image(0, 0, hsFolkTex(this, i % HS_BASE.length), '1_0').setOrigin(.5, .9) }; hsSpawn(this, p, true); p.goal = null; hsFolk.push(p); }
  hsCars.length = 0; [['hsc0', 'none', 1, 5.55, 120], ['hsc1', 'hue-rotate(175deg)', 1, 5.55, 760], ['hsc2', 'grayscale(1) brightness(1.3)', -1, 6.55, 420], ['hsc3', 'grayscale(1) brightness(.6)', -1, 6.55, 1100]].forEach(([k, f, d, r, x]) => { const img = this.add.image(x, 0, hsCarTex(this, k, f)).setOrigin(.5, .8).setDepth((HS_Y + r) * TILE + 6); if (d < 0) img.setFlipX(true); hsCars.push({ img, x, y: (HS_Y + r) * TILE + 6, d, v: 70 }); });
}; }
{ const _up = TownScene.prototype.update; TownScene.prototype.update = function (time, delta) { _up.apply(this, arguments); const dt = Math.min(.05, delta / 1000); try { if (!SIM.paused) hsStep(this, dt * Math.min(3, UI.lastSpeed || 1)); hsTick(this, dt); } catch (e) { console.warn('street life', e); } }; }
window.DISTRICT = 1;
