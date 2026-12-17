// ===== Moments: animated pixel scenes for the things you do, and shops that appear around town =====
const MO_W = 240, MO_H = 100;

// ---------- pixel art ----------
function moPx(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); }
function moText(c, s, x, y, col, size) { c.fillStyle = col; c.font = `bold ${size || 8}px monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x | 0, y | 0); }
// one little person, feet at (x, y)
function moMan(c, x, y, L, step) {
  const top = y - 22, s = step ? (Math.floor(step) % 2 ? 1 : -1) : 0;
  moPx(c, x - 5, y - 1, 11, 2, 'rgba(0,0,0,.3)');
  moPx(c, x - 3, y - 6 - (s > 0), 3, 6, L.pants || '#22222e'); moPx(c, x + 1, y - 6 - (s < 0), 3, 6, L.pants || '#22222e');
  moPx(c, x - 4, top + 9, 9, 8, L.top); moPx(c, x - 6, top + 10, 2, 6, L.top); moPx(c, x + 5, top + 10, 2, 6, L.top);
  moPx(c, x - 3, top + 2, 7, 7, L.skin || '#e8b890'); moPx(c, x - 4, top, 9, 3, L.hair || '#2a1a14'); moPx(c, x - 4, top + 2, 2, L.long ? 8 : 3, L.hair || '#2a1a14');
  moPx(c, x - 1, top + 5, 1, 2, '#1a1420'); moPx(c, x + 2, top + 5, 1, 2, '#1a1420');
}
function moSky(c, a, b) { const g = c.createLinearGradient(0, 0, 0, MO_H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, MO_W, MO_H); }
function moTill(c, x, y, ours, t) {
  moPx(c, x, y, 18, 12, '#2c2f3a'); moPx(c, x + 2, y + 2, 14, 7, ours ? '#2fb8a4' : '#5a5560'); moPx(c, x + 6, y + 12, 6, 3, '#2c2f3a');
  if (ours) { moPx(c, x + 4, y + 4, 2, 3, '#fff'); moPx(c, x + 8, y + 4, 2, 3, '#fff'); moPx(c, x + 12, y + 4, 2, 3, Math.floor(t / 12) % 2 ? '#ffd24a' : '#fff'); }
  else if (Math.floor(t / 14) % 2) moPx(c, x + 8, y + 4, 2, 3, '#ff7a5a');
}
const MO_DRAW = {
  shop(c, t, d) {
    moSky(c, '#3b4a86', '#b98aa8'); moPx(c, 0, 84, MO_W, 16, '#4a4258'); moPx(c, 0, 84, MO_W, 1, '#ffffff22');
    moPx(c, 30, 18, 150, 66, '#e9d9bd'); moPx(c, 30, 14, 150, 6, '#8a6a58');
    for (let i = 0; i < 15; i++) moPx(c, 30 + i * 10, 32, 10, 9, i % 2 ? '#fff6e6' : d.c);
    for (let i = 0; i < 15; i++) moPx(c, 32 + i * 10, 41, 6, 2, i % 2 ? '#fff6e6' : d.c);
    moPx(c, 58, 19, 94, 11, '#1a2a44'); moText(c, d.sign, 105, 25, '#fff6e6');
    moPx(c, 40, 46, 98, 38, d.phase === 'win' ? '#ffe9a8' : '#9fb4d8'); moPx(c, 148, 46, 24, 38, '#5a4030'); moPx(c, 167, 66, 2, 3, '#ffd24a');
    moMan(c, 72, 78, d.look); moPx(c, 58, 70, 70, 14, '#8a5a3a'); moPx(c, 58, 70, 70, 3, '#b8855a');
    moTill(c, 98, 55, d.phase === 'win', t);
    if (d.phase === 'ring') { const k = Math.floor(t / 4) % 2 ? 2 : -2, on = Math.floor(t / 36) % 3 < 2; moPx(c, 200 + (on ? k : 0), 34, 14, 24, '#1a1a24'); moPx(c, 202 + (on ? k : 0), 37, 10, 16, '#7be0d0'); if (on) [0, 1, 2].forEach(i => { moPx(c, 218 + i * 5, 38 - i * 3, 2, 14 + i * 6, `rgba(255,255,255,${.8 - i * .25})`); moPx(c, 194 - i * 5, 38 - i * 3, 2, 14 + i * 6, `rgba(255,255,255,${.8 - i * .25})`); }); }
    if (d.phase === 'talk') { moPx(c, 80, 44, 24, 12, '#fff'); moPx(c, 80, 56, 3, 3, '#fff'); for (let i = 0; i < 3; i++) moPx(c, 85 + i * 6, 49, 3, 3, Math.floor(t / 10) % 4 > i ? '#1a2a44' : '#c8c8d8'); }
    if (d.phase === 'win') {
      const since = t - d.t0, q = Math.min(5, 1 + Math.floor(since / 25));
      for (let i = 0; i < q; i++) { const goal = 150 + i * 17, x = Math.max(goal, 260 - (since - i * 25) * 1.4); moMan(c, x, 96, { top: ['#c04a8a', '#3f8a5a', '#e0873a', '#8a5fd0', '#2f9aa8'][i], hair: ['#17141c', '#d8c070', '#c0583a', '#5a3a22', '#9a9aa4'][i] }, x > goal ? since / 6 : 0); }
      for (let i = 0; i < 6; i++) { const y = 54 - ((since * .7 + i * 17) % 50), x = 108 + Math.sin(i * 7 + since / 14) * 30; moPx(c, x, y, 5, 5, '#ffd24a'); moPx(c, x + 2, y + 1, 1, 3, '#a8781a'); }
      moText(c, '+' + Math.min(d.n, Math.round(since * d.n / 90)), 207, 26, '#fff', 18); moText(c, 'customers', 207, 40, '#ffe9a8');
    }
  },
  office(c, t, d) {
    moPx(c, 0, 0, MO_W, 72, '#3a3360'); moPx(c, 0, 72, MO_W, 28, '#6a5040'); for (let i = 0; i < 12; i++) moPx(c, i * 20, 72, 1, 28, '#00000030');
    for (let i = 0; i < 3; i++) { moPx(c, 70 + i * 46, 12, 34, 26, '#8fc0e8'); moPx(c, 86 + i * 46, 12, 2, 26, '#3a3360'); }
    moPx(c, 14, 24, 28, 56, '#2a2040'); moPx(c, 14, 24, 8, 56, '#8a6a58'); moText(c, 'POStown', 120, 50, '#7be0d0', 10);
    moPx(c, 158, 66, 54, 6, '#b8855a'); moPx(c, 162, 72, 3, 18, '#7a5030'); moPx(c, 205, 72, 3, 18, '#7a5030'); moTill(c, 176, 51, true, t);
    const x = Math.min(142, 28 + t * 1.2); moMan(c, x, 90, d.look, x < 142 ? t / 6 : 0);
    moMan(c, 68, 92, { top: '#c04a8a', hair: '#d8c070' }); moMan(c, 92, 94, { top: '#3f8a5a', hair: '#17141c' });
    if (x >= 142) { const w = Math.floor(t / 14) % 2; moPx(c, 62, 68 - w * 2, 3, 3, '#ffd24a'); moPx(c, 100, 70 - (1 - w) * 2, 3, 3, '#ffd24a'); moText(c, 'Hi ' + d.name + '!', 80, 60, '#fff'); }
  },
  lab(c, t, d) {
    moPx(c, 0, 0, MO_W, 74, '#1d2340'); moPx(c, 0, 74, MO_W, 26, '#33384f');
    for (let s = 0; s < 3; s++) { const x = 30 + s * 68; moPx(c, x, 24, 48, 30, '#0d1224'); for (let i = 0; i < 6; i++) { const w = 8 + ((i * 13 + s * 7 + Math.floor(t / 9)) % 30); moPx(c, x + 4, 28 + i * 4, w, 2, ['#7be0d0', '#ffd24a', '#c28aff'][(i + s) % 3]); } moPx(c, x + 20, 54, 8, 6, '#555a64'); moPx(c, x - 4, 60, 56, 5, '#8a5a3a'); moMan(c, x + 24, 92, { top: ['#2f9aa8', '#8a5fd0', '#e0873a'][s], hair: '#2a1a14' }, d.done ? t / 8 : 0); }
    if (!d.done) for (let i = 0; i < 5; i++) { const a = (t + i * 23) % 60; moPx(c, 40 + i * 40 + a / 4, 20 - a / 4, 2, 2, '#ffe27a'); }
    const k = d.done ? 1 : Math.min(.2, t / 600); moPx(c, 40, 8, 160, 6, '#ffffff22'); moPx(c, 40, 8, 160 * k, 6, '#7be07a'); moText(c, d.done ? 'SHIPPED' : 'BUILDING', 120, 4, '#fff', 7);
  },
  board(c, t) {
    moPx(c, 0, 0, MO_W, MO_H, '#2a2f4a'); for (let i = 0; i < 4; i++) moPx(c, 14 + i * 58, 8, 40, 36, '#4a5a8a');
    moMan(c, 120, 66, { top: '#6a3a8a', hair: '#d8d8e0', long: true }); moMan(c, 56, 70, { top: '#2e3a6a', hair: '#17141c' }); moMan(c, 184, 70, { top: '#3f8a5a', hair: '#c0583a' });
    moPx(c, 30, 66, 180, 14, '#8a5a3a'); moPx(c, 30, 66, 180, 3, '#b8855a'); moPx(c, 110, 69, 20, 6, '#fff6e6'); moText(c, 'BOARD', 120, 90, '#ffd86a', 9);
    if (Math.floor(t / 40) % 2) { moPx(c, 130, 38, 14, 10, '#fff'); moText(c, '!', 137, 43, '#c0392b', 9); }
  },
  villain(c, t) {
    moSky(c, '#140a1e', '#4a1a2e'); const flash = t % 110 < 4; if (flash) moPx(c, 0, 0, MO_W, MO_H, '#ffffff44');
    moPx(c, 150, 10, 56, 90, '#1a1224'); for (let r = 0; r < 9; r++) for (let q = 0; q < 4; q++) moPx(c, 156 + q * 12, 16 + r * 9, 6, 4, (r * 3 + q + Math.floor(t / 50)) % 4 ? '#ff5a5a' : '#3a1a2a'); moText(c, 'TITAN', 178, 6, '#ff7a7a', 9);
    moPx(c, 40, 78, 80, 22, '#3a2230'); c.save(); c.translate(80, 80); c.scale(2, 2); moMan(c, 0, 0, { top: '#15121c', hair: '#c8c8d0', skin: '#e0a27a', pants: '#15121c' }); c.restore();
    moPx(c, 80, 56, 3, 10, '#ff3a3a'); moPx(c, 52, 70, 60, 4, '#5a3040');
  },
  money(c, t) {
    moSky(c, '#10243a', '#1a4a44'); moPx(c, 0, 82, MO_W, 18, '#2c3a3a');
    for (let s = 0; s < 6; s++) { const n = Math.min(3 + s, Math.floor(t / 6) - s); for (let i = 0; i < n; i++) { moPx(c, 50 + s * 26, 78 - i * 6, 18, 5, '#ffd24a'); moPx(c, 50 + s * 26, 78 - i * 6, 18, 1, '#fff2b0'); } }
    moMan(c, 24, 90, { top: '#2f9aa8', hair: '#17141c' }, t / 14);
  },
  party(c, t) {
    moSky(c, '#0e0b22', '#3a2457');
    [[10, 46, 44, 'HQ'], [62, 58, 40, ''], [150, 52, 36, ''], [192, 42, 42, '']].forEach((b, i) => { moPx(c, b[0], 84 - b[1], b[2], b[1], ['#2a2f5a', '#33406e', '#3a2f5a', '#2c3a66'][i]); for (let r = 0; r < b[1] / 10 - 1; r++) for (let q = 0; q < b[2] / 10 - 1; q++) moPx(c, b[0] + 5 + q * 10, 88 - b[1] + r * 10, 5, 5, '#ffd86a'); });
    moPx(c, 0, 84, MO_W, 16, '#231c3a');
    for (let f = 0; f < 3; f++) { const a = (t + f * 27) % 70, x = 50 + f * 70, y = 26 + (f % 2) * 12; if (a < 40) for (let i = 0; i < 12; i++) { const r = a * .6; moPx(c, x + Math.cos(i * .524) * r, y + Math.sin(i * .524) * r, 2, 2, ['#ffd24a', '#7be0d0', '#ff7ac0'][f]); } }
    moPx(c, 112, 56, 16, 12, '#ffd24a'); moPx(c, 108, 58, 4, 6, '#ffd24a'); moPx(c, 128, 58, 4, 6, '#ffd24a'); moPx(c, 117, 68, 6, 6, '#d8a82a'); moPx(c, 110, 74, 20, 4, '#d8a82a');
    ['#c04a8a', '#3f8a5a', '#e0873a', '#8a5fd0'].forEach((col, i) => moMan(c, [70, 92, 148, 170][i], 97 - (Math.floor(t / 9 + i) % 2) * 3, { top: col, hair: '#2a1a14' }));
  }
};

// ---------- the overlay ----------
const moBusy = () => !!((window.cardGap && window.cardGap()) || document.querySelector('.jcard') || document.getElementById('ob') || !SIM.biz || !SIM.biz.teamDone || SIM.over || (SIM.flags.ended && !SIM.flags.continued) || getComputedStyle(document.getElementById('welcome')).display !== 'none');
function moCanvas(kind, data) {
  const cv = document.createElement('canvas'); cv.width = MO_W; cv.height = MO_H; cv.setAttribute('aria-hidden', 'true'); cv.className = 'mo-cv';
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; let t = 0, last = 0, seen = false;
  const frame = () => { try { MO_DRAW[kind](c, t, data); } catch (e) { console.warn('moment', e); } };
  const loop = ts => { if (cv.isConnected) seen = true; else if (seen) return; if (ts - last > 33) { last = ts; t++; data.t = t; frame(); } requestAnimationFrame(loop); };
  data.t = 0; frame(); requestAnimationFrame(loop); return cv;
}
function moment(kind, data) {
  const prev = SIM.paused; UI.setSpeed(0);
  const el = document.createElement('div'); el.className = 'jcard mo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="mo-box"><div class="mo-stage"></div><div class="mo-body" aria-live="polite"></div></div>';
  el.querySelector('.mo-stage').appendChild(moCanvas(kind, data)); document.body.appendChild(el); sfx('blip');
  const M = {
    el, data,
    say(o) { // {kicker, title, text, quote, who, extra, btns:[{l, h, run, ghost}]}
      const b = el.querySelector('.mo-body');
      b.innerHTML = `<div class="mo-k">${o.kicker || ''}</div><h2>${o.title || ''}</h2>${o.quote ? `<blockquote><b>${o.who}</b> “${o.quote}”</blockquote>` : ''}${o.text ? `<p>${o.text}</p>` : ''}${o.extra || ''}<div class="mo-btns">${o.btns.map((x, i) => `<button class="${x.ghost ? 'mo-ghost' : 'mo-go'}" data-mo="${i}">${x.l}${x.h ? `<small>${x.h}</small>` : ''}</button>`).join('')}</div>`;
      b.onclick = e => { const t = e.target.closest('[data-mo]'); if (t) o.btns[+t.dataset.mo].run(M); };
      const f = b.querySelector('button'); if (f) f.focus({ preventScroll: true });
    },
    close(then) { el.remove(); if (!prev && !SIM.over) UI.setSpeed(UI.lastSpeed || 1); if (then) setTimeout(then, 50); }
  };
  return M;
}
const moNextGoal = () => { const P = PG(), C = CHAPTERS[P.n]; if (!C || P.fresh) return null; const i = C.g.findIndex((g, k) => !P.done[gKey(P.n, k)]); return i < 0 ? null : C.g[i]; };
const moEndBtns = (first) => { try { progTick(); } catch (e) { } const g = moNextGoal(), out = first ? [first] : [];
  if (g) out.push({ l: `Next: ${g.n} →`, run: M => M.close(g.go) });
  out.push({ l: 'Back to the town', ghost: 1, run: M => M.close() }); return out; };

// ---------- shops around town ----------
const MO_SPOTS = [[29, 7], [7, 6], [32, 8], [4, 7], [29, 4], [32, 3], [29, 10], [6, 4], [18, 19], [2, 10], [38, 5], [1, 14], [29, 1], [5, 1], [35, 7], [1, 7], [38, 2], [1, 17], [2, 1], [9, 22]];
const moShops = () => SIM.biz.shops || (SIM.biz.shops = []);
let moDrawn = [];
function moAddShop(name, col) { const L = moShops(); if (L.length >= MO_SPOTS.length) return null; const used = new Set(L.map(x => x.spot)), spot = MO_SPOTS.findIndex((x, i) => !used.has(i)); const s = { n: name, c: col, spot, born: 1 }; L.push(s); moSyncShops(); return s; }
function moRemoveShop(name) { const L = moShops(), i = L.findIndex(s => s.n === name); if (i < 0) return; L.splice(i, 1); moDrawn.forEach(g => g.destroy()); moDrawn = []; moSyncShops(); }
const moShopXY = s => { const [tx, ty] = MO_SPOTS[s.spot]; return { x: tx * TILE + 16, y: ty * TILE + 30 }; };
function moSyncShops() {
  const sc = typeof UI !== 'undefined' && UI.sc; if (!sc || !sc.add || !SIM.biz) return; const L = SIM.biz.shops || [];
  // older saves may point at spots that no longer exist
  for (let i = L.length - 1; i >= 0; i--) if (!MO_SPOTS[L[i].spot]) { const used = new Set(L.map(x => x.spot)), free = MO_SPOTS.findIndex((x, k) => !used.has(k)); if (free < 0) L.splice(i, 1); else L[i].spot = free; }
  while (moDrawn.length > L.length) moDrawn.pop().destroy();
  for (let i = moDrawn.length; i < L.length; i++) {
    const s = L[i], p = moShopXY(s), g = sc.add.graphics(), col = parseInt(s.c.slice(1), 16);
    g.fillStyle(0x000000, .25).fillEllipse(0, 2, 56, 12);
    g.fillStyle(0xe9d9bd).fillRect(-24, -30, 48, 32); g.fillStyle(0x8a6a58).fillRect(-26, -36, 52, 7);
    for (let k = 0; k < 6; k++) g.fillStyle(k % 2 ? 0xfff6e6 : col).fillRect(-24 + k * 8, -24, 8, 7);
    g.fillStyle(0xffe9a8).fillRect(-19, -13, 24, 12); g.fillStyle(0x5a4030).fillRect(10, -15, 10, 17);
    g.fillStyle(0x2fb8a4).fillRect(-12, -9, 8, 6); g.fillStyle(0x2c2f3a).fillRect(-10, -3, 4, 2);
    g.fillStyle(0x2fb8a4).fillRect(16, -48, 2, 12); g.fillStyle(0x2fb8a4).fillRect(18, -48, 10, 7);
    const tx = sc.add.text(0, -40, s.n, { fontFamily: 'Pixelify Sans, monospace', fontSize: '10px', color: '#ffffff', backgroundColor: '#1a2a44', padding: { x: 3, y: 1 } }).setOrigin(.5, 1); tx.setResolution(3);
    const box = sc.add.container(p.x, p.y, [g, tx]).setDepth(p.y); moDrawn.push(box);
    if (s.born) { delete s.born; box.setScale(.1); sc.tweens.add({ targets: box, scale: 1, duration: 700, ease: 'Back.easeOut' }); }
  }
}
setInterval(() => { try { moSyncShops(); } catch (e) { console.warn('shops', e); } }, 1000);
function moShowShop(s) { if (!s) return; const p = moShopXY(s); UI.sc.jumpTo(p.x, p.y - 20, 2); setTimeout(() => { try { for (let i = 0; i < 10; i++) UI.sc.spawnPart('spark', p.x + rnd(-24, 24), p.y - 24 + rnd(-20, 10), rnd(-24, 24), rnd(-50, -10), .9, .8, 21000); UI.sc.popIcon('em_coin', p.x, p.y - 54, 18); } catch (e) { } }, 600); }

// ---------- the sales call ----------
const MO_PITCH = {
  rel: { l: '“It keeps selling when the internet drops.”', h: 'Lead on reliability' },
  price: { l: '“A fair monthly price, and you can leave any time.”', h: 'Lead on price' },
  feat: { l: '“Stock, staff and card payments on one screen.”', h: 'Lead on features' },
  fast: { l: '“We set you up this afternoon, before the evening rush.”', h: 'Lead on speed' },
  help: { l: '“A real person answers, seven days a week.”', h: 'Lead on support' }
};
const MO_LEADS = [
  { n: 'Rosa’s Café', sign: "ROSA'S CAFE", who: 'Rosa', c: '#d8584a', want: 'rel', look: { top: '#c04a8a', hair: '#17141c', long: true }, q: 'My till froze on Saturday with a queue out of the door. Never again.', yes: 'If it really stays up, I’m in.' },
  { n: 'Tony’s Barbers', sign: "TONY'S CUTS", who: 'Tony', c: '#3f6fb8', want: 'price', look: { top: '#2e3a6a', hair: '#9a9aa4' }, q: 'I’m stuck in a five-year contract and I count every penny of it.', yes: 'No lock-in? Send it over.' },
  { n: 'Patel’s Corner', sign: "PATEL'S", who: 'Priti', c: '#3f8a5a', want: 'feat', look: { top: '#e0873a', hair: '#17141c', long: true }, q: 'I do stock on paper, rotas on my phone and cards on another box.', yes: 'One screen. You’ve just given me Sundays back.' },
  { n: 'The Copper Kettle', sign: 'COPPER KETTLE', who: 'Bea', c: '#b86a28', want: 'rel', look: { top: '#3f8a5a', hair: '#c0583a', long: true }, q: 'We’re in a valley. The signal comes and goes all day.', yes: 'Then the signal can do what it likes.' },
  { n: 'Juno Records', sign: 'JUNO RECORDS', who: 'Marlon', c: '#8a5fd0', want: 'feat', look: { top: '#6a6f7a', hair: '#1a1a1a' }, q: 'Nine thousand records and I never know which ones I’ve sold.', yes: 'It counts them for me? Sold.' },
  { n: 'Greenleaf Grocers', sign: 'GREENLEAF', who: 'Owen', c: '#4a9a6a', want: 'price', look: { top: '#2f9aa8', hair: '#d8c070' }, q: 'Margins are thin. My last supplier put prices up twice this year.', yes: 'A price that stays put. Go on then.' },
  { n: 'Fry Day', sign: 'FRY DAY', who: 'Sana', c: '#e0a030', want: 'rel', look: { top: '#a83a3a', hair: '#2a1a14' }, q: 'Friday night is half my week. If the till dies, so do I.', yes: 'Fridays are safe with you, then.' },
  { n: 'Paws & Co', sign: 'PAWS & CO', who: 'Kit', c: '#c85a9a', want: 'feat', look: { top: '#3a5aa8', hair: '#5a3a22' }, q: 'I run out of dog food and find out when a Labrador tells me.', yes: 'Low-stock alerts? The dogs thank you.' },
  { n: 'Bloom Room', sign: 'BLOOM ROOM', who: 'Femi', c: '#c85a9a', want: 'fast', look: { top: '#3f8a5a', hair: '#17141c' }, q: 'Mother’s Day is Sunday and my old till has just died.', yes: 'This afternoon? You’re an angel.' },
  { n: 'Spoke & Chain', sign: 'SPOKE & CHAIN', who: 'Greta', c: '#3f6fb8', want: 'help', look: { top: '#e0873a', hair: '#d8c070', long: true }, q: 'Last time it broke I spent two hours talking to a chatbot.', yes: 'A human. What a thought.' },
  { n: 'The Pantry', sign: 'THE PANTRY', who: 'Hamish', c: '#4a9a6a', want: 'help', look: { top: '#6a6f7a', hair: '#9a9aa4' }, q: 'I’m no good with computers. Who do I shout for when it beeps?', yes: 'Seven days? Even Sundays? Right then.' },
  { n: 'Scoop Dreams', sign: 'SCOOP DREAMS', who: 'Lotte', c: '#e0a030', want: 'fast', look: { top: '#c04a8a', hair: '#5a3a22', long: true }, q: 'Heatwave on Saturday. I can’t be shut a single hour.', yes: 'Be quick and it’s yours.' }
];
let moForced = 0;
{ const P = PLAYS.find(x => x.id === 'lead'); const _run = P.run; P.run = () => { if (!moForced) return _run(); const n = moForced; bonusCust(n / merchants()); sfx('coin'); screenFx('win', 1200); return `Closed ${n} new customers.`; }; P.h = 'Call a shop owner: 80-180 new customers, more if your pitch fits'; }

function moCall(doPlay) {
  const b = SIM.biz; if (!b.leadDeck || !b.leadDeck.length) b.leadDeck = stShuffle(MO_LEADS.map((x, i) => i)); const L = MO_LEADS[b.leadDeck[b.leadDeck.length - 1]] || MO_LEADS[0], twist = b.leadTwist !== undefined ? b.leadTwist : (b.leadTwist = Math.random() < .14 ? 'chain' : Math.random() < .12 ? 'rival' : ''), P = PLAYS.find(x => x.id === 'lead');
  const d = { sign: L.sign, c: L.c, look: L.look, phase: 'ring' }, M = moment('shop', d);
  M.say({ kicker: '☎️ Hot lead', title: `${L.who} at ${L.n} is waiting`, text: `${twist === 'chain' ? '<b>⭐ ' + L.who + ' also runs two other shops.</b> ' : twist === 'rival' ? '<b>🦈 A rival is on the other line. Get it right.</b> ' : 'A shop owner with a till problem. '}The call costs £${P.c}k and 1 Focus.`, btns: [
    { l: `📞 Call ${L.who}`, run: talk }, { l: 'Not now', ghost: 1, run: m => m.close() }] });
  function talk() {
    d.phase = 'talk'; sfx('blip');
    M.say({ kicker: 'On the phone', title: 'What do you say?', who: L.who + ':', quote: L.q, btns: stShuffle([L.want].concat(stShuffle(Object.keys(MO_PITCH).filter(k => k !== L.want)).slice(0, 2))).map(k => ({ l: MO_PITCH[k].l, h: MO_PITCH[k].h, run: () => close(k) })) });
  }
  function close(k) {
    const fit = k === L.want, n = Math.round((fit ? 140 + Math.random() * 50 : twist === 'rival' ? 35 + Math.random() * 30 : 75 + Math.random() * 45) * (twist === 'chain' ? 1.7 : twist === 'rival' && fit ? 1.3 : 1));
    const was = (b.playCd || {}).lead, t0 = toast; moForced = n; toast = () => { }; try { doPlay(); } finally { toast = t0; moForced = 0; }
    if ((b.playCd || {}).lead === was) { M.close(); return doPlay(); }
    b.leadDeck.pop(); delete b.leadTwist; const shop = moAddShop(L.n, L.c); if (twist === 'chain' && fit) { moAddShop(L.who + '’s No. 2', L.c); moAddShop(L.who + '’s No. 3', L.c); } let mo = 0; try { mo = n * arpuNow().tot / 1000; } catch (e) { }
    d.phase = 'win'; d.n = n; d.t0 = d.t; sfx('win'); confetti(24);
    M.say({ kicker: fit ? '⭐ Great pitch' : '✅ Signed', title: `${L.n} is on POStown`, who: L.who + ':', quote: fit ? L.yes : 'All right, we’ll give it a go.',
      text: `${L.who} tells the neighbours: <b>${n} new customers</b>${mo ? `, about <b>£${mo.toFixed(1)}k more a month</b>` : ''}.${fit ? '' : ` Listen for what worries them: a pitch that fits wins far more.`}`,
      btns: moEndBtns({ l: '🗺 See the shop in town', run: m => m.close(() => moShowShop(shop)) }) });
  }
}
{ const _pp = playPlay; playPlay = function (id) {
  const b = SIM.biz, P = id === 'lead' && PLAYS.find(x => x.id === id);
  if (!P || window.QA || moForced || moBusy() || ((b.playCd || {}).lead || 0) > SIM.min || SIM.fin.cash < P.c + 200 || FOC().avail < 1) return _pp(id);
  if (typeof closePop === 'function') closePop(); moCall(() => _pp(id));
}; }

// ---------- a new face ----------
{ const _h = hireCandidate; hireCandidate = function (cand) {
  const n = SIM.agents.length, r = _h(cand);
  try { if (!window.QA && SIM.agents.length > n && r && r.a && !moBusy()) { const a = r.a, k = a.def.look || {}; if (typeof closePop === 'function') closePop();
    const d = { look: { top: (k.top || '#2f9aa8'), hair: k.hair, skin: k.skin, pants: k.pants, long: k.hs === 'long' || k.hs === 'bob' }, name: a.name }, M = moment('office', d);
    M.say({ kicker: '🤝 New hire', title: `${esc(a.name)} joins as ${esc(a.def.role)}`, text: `${esc(a.def.focus || '')}. ${esc((cand.notes || [])[0] || '')}. You’ll see ${esc(a.name)} walking around town from today or tomorrow.`,
      btns: moEndBtns({ l: `👀 Find ${esc(a.name)}`, run: m => m.close(() => { UI.select(a.id); UI.sc.focus(a.id, true); }) }) }); } } catch (e) { console.warn('hire scene', e); }
  return r;
}; }

// ---------- builds: watch the lab for starts and ships ----------
const moSeen = { proj: null, live: null };
function moLabTick() {
  if (window.QA || !SIM.biz || !SIM.biz.teamDone) return; const R = RB(), proj = R.proj.map(p => p.id), live = Object.keys(R.live);
  if (moSeen.proj === null || moSeen.owner !== SIM.biz) { moSeen.owner = SIM.biz; moSeen.proj = proj; moSeen.live = live; return; }
  if (moBusy()) return;
  const shipped = live.find(id => !moSeen.live.includes(id)), started = proj.find(id => !moSeen.proj.includes(id));
  moSeen.proj = proj; moSeen.live = live; const id = shipped || started; if (!id) return; const f = featOf(id); if (!f) return;
  if (typeof closePop === 'function') closePop(); const M = moment('lab', { done: !!shipped });
  if (shipped) { sfx('win'); confetti(30); M.say({ kicker: R.live[id].flaw ? '🐞 Shipped, with bugs' : '🚀 Shipped', title: `${esc(f.n)} is live`, text: R.live[id].flaw ? 'It works, mostly. You get half the lift until the team tidies it up.' : 'Every till in town just got better, and each customer is now worth more.', btns: moEndBtns() }); }
  else { const p = R.proj.find(x => x.id === id), days = Math.max(1, Math.ceil((p.until - SIM.min) / 1440)); M.say({ kicker: '🧪 Build started', title: esc(f.n), text: `The dev team has pulled up their chairs. Ready in about <b>${days} day${days > 1 ? 's' : ''}</b>; watch the R&D Lab for progress.`, btns: moEndBtns() }); }
}

// ---------- chapters ----------
const MO_STORY = [
  { in: 'The café your family ran closed after three days with a dead till. You quit Titan POS the same week.', out: ['First calls made, first hire in, first build on the bench. It looks like a company now.', 'Someone has ordered business cards. That makes it real.', 'Three weeks ago this was a kitchen table. Look at it now.'] },
  { in: 'Shop owners talk. Give them a reason to say your name.', out: ['Regulars. People you have never met are recommending you.', 'A stranger in the queue says your name. You pretend not to hear, and grin.'] },
  { in: 'Titan has not noticed yet. Get big enough that they must.', out: ['You are on the map, and Marcus Vale has just asked who you are.', 'A Titan salesman was seen reading your leaflet. Twice.'] },
  { in: 'Growth costs money. Investors want proof.', out: ['The money is in. Dame Margaret, your new chair, expects a return on it.', 'The bank now answers on the first ring.'] },
  { in: 'Three companies stand between you and third place.', out: ['Contender. The trade press has stopped spelling your name wrong.', 'Rivals are holding meetings about you.'] },
  { in: 'Titan stops being polite from here.', out: ['Only Titan is left above you.', 'Second place. Nobody remembers second place, so keep going.'] },
  { in: 'Pass Marcus Vale.', out: ['Number one. In your old office, someone has gone very quiet.', 'Top of the table. Your mum has framed the article.'] },
  { in: 'One good week is luck. Open a real gap.', out: ['Clear water. Now hold it.', 'The gap is real. So is the target on your back.'] },
  { in: 'Thirty days at the top and it is yours.', out: ['The town runs on your tills. Rosa would have liked that.', 'Every shop window on the high street has your sticker in it.'] }
];
function moChapterTick() {
  if (window.QA || moBusy()) return; const P = PG(); if (!P.fresh) return; const p = document.getElementById('pop'); if (p && !p.hidden) return;
  const i = P.fresh - 1, D = CHAPTERS[i], N = CHAPTERS[P.n], M = moment(i % 3 === 0 ? 'party' : i % 3 === 1 ? 'money' : 'party', {}); P.fresh = 0; sfx('win'); confetti(40);
  const shop = moAddShop(['The Flower Stall', 'Book Nook', 'Sweet Tooth', 'Bike Shed', 'Deli Uno', 'Plant Room', 'Toy Box', 'Noodle Bar', 'Old Forge'][i % 9], ['#c85a9a', '#3f6fb8', '#e0a030', '#4a9a6a', '#d8584a'][i % 5]);
  M.say({ kicker: `Chapter ${i + 1} complete`, title: D.n, text: pick(MO_STORY[i].out), extra: `<div class="mo-rw">🎁 ${D.r}${shop ? ` · ${shop.n} signs up` : ''}</div>${N ? `<div class="mo-next"><b>Chapter ${P.n + 1}: ${N.n}</b><span>${MO_STORY[P.n].in}</span><ul>${N.g.map(g => `<li>${g.n}</li>`).join('')}</ul></div>` : ''}`,
    btns: N ? [{ l: `Start: ${N.g[0].n} →`, run: m => m.close(N.g[0].go) }, { l: 'Back to the town', ghost: 1, run: m => m.close() }] : [{ l: 'Finish', run: m => m.close() }] });
}
setInterval(() => { try { moLabTick(); moChapterTick(); } catch (e) { console.warn('moments', e); } }, 500);

// ---------- every story card gets a picture ----------
const MO_ART = { '🏪': 'shop', '🎩': 'board', '🦈': 'villain', '🕵️': 'villain', '🏛️': 'villain', '💼': 'villain', '👀': 'villain', '💸': 'money', '💰': 'money', '🤝': 'board', '🔥': 'party', '🏁': 'party', '👑': 'party', '🌱': 'party', '🛠️': 'shop', '☕': 'shop' };
{ const _sc = storyCard; storyCard = function (o) {
  const el = _sc(o);
  try { const box = el.firstElementChild, kind = MO_ART[o.ic] || (/vale|titan/i.test((o.title || '') + (o.text || '')) ? 'villain' : /board|margaret|invest/i.test((o.title || '') + (o.text || '')) ? 'board' : 'party');
    const cv = moCanvas(kind, { sign: 'PENNY & SONS', c: '#3f6fb8', look: { top: '#8a5fd0', hair: '#c0583a', long: true }, phase: 'idle' });
    if (box.firstElementChild) box.firstElementChild.style.display = 'none'; box.prepend(cv); cv.style.marginBottom = '12px'; } catch (e) { console.warn('story art', e); }
  return el;
}; }

{ const st = document.createElement('style'); st.textContent = `
.mo{position:fixed;inset:0;z-index:62;background:rgba(8,6,16,.78);display:flex;align-items:center;justify-content:center;padding:12px}
.mo-box{width:100%;max-width:520px;max-height:94vh;overflow:auto;background:#0D223E;border:1px solid #ffd86a;border-radius:16px;color:#C7D6EE;font:14px/1.5 Poppins,'Segoe UI',system-ui,sans-serif;animation:moIn .25s cubic-bezier(.2,.9,.3,1.2)}
@keyframes moIn{from{opacity:0;transform:translateY(16px) scale(.96)}}
.mo-cv{display:block;width:100%;height:auto;aspect-ratio:240/100;image-rendering:pixelated;border-radius:12px}.mo-stage .mo-cv{border-radius:15px 15px 0 0}
.mo-body{padding:14px 18px 18px}.mo-k{color:#ffd86a;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase}.mo h2{color:#fff;font-size:19px;margin:2px 0 8px}.mo p{margin:0 0 10px}
.mo blockquote{margin:0 0 10px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.08);color:#fff}
.mo-btns{display:flex;flex-direction:column;gap:8px}.mo-btns button{font:inherit;font-weight:600;cursor:pointer;border-radius:10px;min-height:44px;padding:8px 14px;border:1px solid transparent}
.mo-btns small{display:block;font-weight:400;font-size:11.5px;opacity:.75}.mo-go{background:#ffd86a;color:#0D223E}.mo-ghost{background:none;border-color:rgba(255,255,255,.25)!important;color:#C7D6EE}.mo-btns button:hover{filter:brightness(1.08)}.mo-btns button:focus-visible{outline:3px solid #fff}
.mo-rw{color:#ffd86a;font-weight:600;margin-bottom:10px}.mo-next{border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:8px 12px;margin-bottom:10px}.mo-next b{color:#fff;display:block}.mo-next ul{margin:6px 0 0;padding-left:18px}
@media (max-height:520px){.mo-box{max-width:760px;display:flex;align-items:stretch}.mo-stage{flex:0 0 44%;align-self:center;padding-left:8px}.mo-stage .mo-cv{border-radius:12px}.mo-body{flex:1;overflow:auto;max-height:92vh;padding:10px 14px}.mo h2{font-size:16px}}
@media (prefers-reduced-motion:reduce){.mo-box{animation:none}}`; document.head.appendChild(st); }
