// ===== Campus: building tiers you can see, synergy sets, build animations and a roof-peek when you shop =====
const CAMP_N = ['Starter', 'Fitted', 'Premium', 'Landmark'], CAMP_COST = [0, 40, 160, 450], CAMP_RUN = [0, 2, 6, 14], CAMP_OUT = [0, .04, .08, .12], CAMP_ENG = [0, .3, .6, 1], CAMP_STR = [0, 0, -.3, -.5], CAMP_BRAND = [0, 0, 0, .3];
const CAMP_B = { hq: ['🏢', 'Head Office'], eng: ['🧪', 'Engineering Hub'], sales: ['📞', 'Sales Floor'] };
const CAMP = () => { const b = SIM.biz; if (b.camp && !Array.isArray(b.camp) && b.camp.hq) { b.campus = b.camp; b.camp = []; } if (!b.campus) b.campus = { hq: 1, eng: 1, sales: 1, bld: {} }; if (!b.campus.bld) b.campus.bld = {}; return b.campus; };
const campLv = id => { const b = SIM.biz; if (b && b.camp && !Array.isArray(b.camp) && b.camp.hq) CAMP(); return (b && b.campus && b.campus[id]) || 1; };
const campStaff = id => SIM.agents.filter(a => live(a) && a.def.desk[0] === id);
const campRun = () => SIM.biz && SIM.biz.campus ? Object.keys(CAMP_B).reduce((s, k) => s + CAMP_RUN[campLv(k) - 1], 0) : 0;

// ---- effects
{ const _ef = enabF; enabF = function (a) { return _ef(a) * (1 + CAMP_OUT[campLv(a.def.desk[0]) - 1]); }; }
{ const _t = toolRunCost; toolRunCost = function () { return _t() + campRun(); }; }
{ const _oe = officeEff; officeEff = function () { const e = _oe(); SETS.forEach(S => { if (S.need.every(id => SIM.office && SIM.office[id])) { Object.entries(S.bonus).forEach(([k, v]) => { if (k === 'kpi') Object.entries(v).forEach(([kk, vv]) => { e.kpi[kk] = (e.kpi[kk] || 0) + vv; }); else e[k] = (e[k] || 0) + v; }); } });
  e.out *= 1 + clamp((SIM.agents.length - 8) * .025, 0, .5); return e; }; }
// per-half-hour building perks and construction progress
{ const _om = orgMinute; orgMinute = function () { _om(); const b = SIM.biz; if (!b || !b.build || SIM.over) return; const C = CAMP();
  Object.entries(C.bld).forEach(([id, B]) => { if (SIM.min >= B.until) { delete C.bld[id]; C[id] = B.to; campDone(id, B.to); } });
  if (Math.floor(SIM.min / 30) !== SIM._cp) { SIM._cp = Math.floor(SIM.min / 30); const k = 1 / 48;
    Object.keys(CAMP_B).forEach(id => { const L = campLv(id) - 1; if (!L) return; campStaff(id).forEach(a => { if (CAMP_ENG[L] && a.engage < 92) eng(a, CAMP_ENG[L] * k); if (CAMP_STR[L]) mood(a, 'stress', CAMP_STR[L] * k); }); if (CAMP_BRAND[L]) kpiAdd('brand', CAMP_BRAND[L] * k); }); checkSets(); } }; }
function checkSets() { const b = SIM.biz; b.setsDone = b.setsDone || {}; SETS.forEach(S => { if (!b.setsDone[S.id] && S.need.every(id => SIM.office && SIM.office[id])) { b.setsDone[S.id] = 1; toast(S.ic, `Set complete: ${S.n}`, S.d, 'big'); headline(S.ic, `Campus set complete: ${S.n}. ${S.d}`); confetti(40); sfx('win'); addXP(120, 'completed an office set'); } }); }
const SETS = [
  { id: 'cafe', ic: '🥐', n: 'Café Culture', need: ['coffee2', 'terrace2', 'kitchen'], bonus: { cult: .3, eng: .4 }, d: 'Culture +0.3/day, engagement +0.4/day' },
  { id: 'war', ic: '🎯', n: 'War Room', need: ['screens2', 'bell2', 'meet'], bonus: { out: .03, kpi: { strategy: .4, pipeline: .4 } }, d: 'Output +3%, strategy and pipeline up' },
  { id: 'deep', ic: '🧠', n: 'Deep Tech', need: ['lab', 'pods', 'train2'], bonus: { out: .02, kpi: { product: .6 } }, d: 'Output +2%, product +0.6/day' },
  { id: 'well', ic: '🧘', n: 'Wellbeing Wing', need: ['gym2', 'nap', 'pond'], bonus: { stress: -1, eng: .6 }, d: 'Stress −1/day, engagement +0.6/day' },
  { id: 'fun', ic: '🎪', n: 'Fun Factory', need: ['games2', 'kart', 'arcade'], bonus: { eng: 1.5, rel: .5 }, d: 'Engagement +1.5/day, friendships grow' },
  { id: 'fort', ic: '🏰', n: 'Fortress', need: ['security2', 'solar', 'hub'], bonus: { kpi: { platform: .8, nps: .5 } }, d: 'Platform +0.8/day, NPS +0.5/day' }
];

// ---- upgrading a building
function campStart(id) {
  const C = CAMP(), lv = campLv(id); if (C.bld[id]) return 'Already under construction.'; if (lv >= 4) return 'Already a landmark.'; const cost = CAMP_COST[lv]; if (SIM.fin.cash < cost + 500) return 'Not enough cash headroom.';
  finInvest(`Campus: ${CAMP_B[id][1]} to ${CAMP_N[lv]}`, cost); C.bld[id] = { to: lv + 1, until: SIM.min + 180, from: SIM.min }; focusB(id); sfx('coin'); toast('🏗️', `Building: ${CAMP_B[id][1]} → ${CAMP_N[lv]}`, 'Ready in about 3 hours'); headline('🏗️', `Construction starts on the ${CAMP_B[id][1]} (${CAMP_N[lv]})`); return '';
}
function campDone(id, lv) { addXP(60 + lv * 40, 'campus upgrade'); focusB(id); confetti(45); screenFx('win', 1800); sfx('win'); toast('🎉', `${CAMP_B[id][1]}: ${CAMP_N[lv - 1]}`, `Output +${Math.round(CAMP_OUT[lv - 1] * 100)}% for everyone who works there`, 'big'); headline('🎉', `The ${CAMP_B[id][1]} is now ${CAMP_N[lv - 1]}`, false); const g = gm().stats; g.campLv = Math.max(g.campLv || 0, lv); }
ACH.push(['camp3', '🏙️', 'City Skyline', 'Take a building to Premium', g => (g.stats.campLv || 0) >= 3, 200], ['camp4', '🌆', 'Landmark', 'Take a building to Landmark', g => (g.stats.campLv || 0) >= 4, 350], ['set1', '🧩', 'Matched Set', 'Complete an office synergy set', () => Object.keys((SIM.biz && SIM.biz.setsDone) || {}).length >= 1, 200]);

// ---- the Office tab: buildings, sets, then the items
const _oldOfficeHTML = officeHTML;
function campusHTML() {
  const C = CAMP(); const cards = Object.keys(CAMP_B).map(id => { const lv = campLv(id), B = C.bld[id], n = campStaff(id).length, nx = lv < 4 ? lv : null, [ic, nm] = CAMP_B[id];
    const pips = [1, 2, 3, 4].map(i => `<span style="color:${i <= lv ? '#ffd24a' : '#555'}">●</span>`).join('');
    const now = `Output +${Math.round(CAMP_OUT[lv - 1] * 100)}%${CAMP_ENG[lv - 1] ? ` · engagement +${CAMP_ENG[lv - 1]}/day` : ''}${CAMP_BRAND[lv - 1] ? ` · brand +${CAMP_BRAND[lv - 1]}/day` : ''}`;
    const nxt = nx ? `Next: <b>${CAMP_N[nx]}</b> +${Math.round(CAMP_OUT[nx] * 100)}% output · ${fmtK(CAMP_COST[nx])} + ${fmtK(CAMP_RUN[nx] - CAMP_RUN[lv - 1])}/mo` : 'Fully built';
    const prog = B ? `<div class="bar" style="margin:5px 0"><i style="width:${clamp((SIM.min - B.from) / (B.until - B.from) * 100, 0, 100)}%;background:#ffd24a"></i></div><div class="sm mut">🏗️ Building… ${Math.max(0, Math.ceil((B.until - SIM.min) / 60))}h left</div>` : '';
    return `<div class="card" style="margin:4px 0"><div class="row" style="gap:8px;align-items:center"><span style="font-size:22px">${ic}</span><div style="flex:1"><b>${nm}</b> <span class="sm mut">${n} staff</span><div class="sm">${pips} <b>${CAMP_N[lv - 1]}</b></div></div><button class="btn sm ${B || lv >= 4 || SIM.fin.cash < CAMP_COST[lv] + 500 ? '' : 'on'}" data-cup="${id}" ${B || lv >= 4 ? 'disabled' : ''}>${B ? 'Building' : lv >= 4 ? 'Max' : SIM.fin.cash < CAMP_COST[lv] + 500 ? fmtK(CAMP_COST[lv] + 500 - SIM.fin.cash) + ' short' : 'Upgrade'}</button></div><div class="sm mut" style="margin-top:3px">${now}</div><div class="sm mut">${nxt}</div>${prog}</div>`; }).join('');
  return `<h3>🏙️ Campus buildings</h3><div class="sm mut" style="margin-bottom:4px">Upgrade a building and it visibly grows: rooftop gardens, solar, a landmark sign. Everyone who works there is more productive and happier.</div>${cards}`; }
function setsHTML() { SIM.office = SIM.office || {}; return `<h3>🧩 Synergy sets</h3><div class="sm mut" style="margin-bottom:4px">Buy all three items in a set for a bonus on top of what each gives alone.</div>` + SETS.map(S => { const have = S.need.filter(id => SIM.office[id]).length, done = have === S.need.length;
    return `<div class="card" style="margin:3px 0;${done ? 'border-color:#7be07a' : ''}"><div class="row" style="gap:8px;align-items:center"><span style="font-size:20px">${S.ic}</span><div style="flex:1"><b class="sm">${S.n}</b> <span class="sm ${done ? 'up' : 'mut'}">${have}/3${done ? ' · active' : ''}</span><div class="sm mut">${S.need.map(id => { const o = OFFICE.find(x => x.id === id); return `<span style="${SIM.office[id] ? 'color:#7be07a' : 'opacity:.45'}">${SIM.office[id] ? '✓' : '○'} ${o.ic} ${o.n.split(' ').slice(0, 2).join(' ')}</span>`; }).join(' · ')}</div><div class="sm mut">${S.d}</div></div></div></div>`; }).join(''); }
officeHTML = function () { return campusHTML() + setsHTML() + _oldOfficeHTML(); };
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-cup]'); if (t) { const m = campStart(t.dataset.cup); if (m) toast('⚠️', 'Cannot upgrade yet', m, 'bad'); this.renderTab(true); return; } return _bc.call(this, e); }; }
{ const _rt = UI.renderTab; UI.renderTab = function (f) { if (typeof _swap === "undefined" || !_swap) window.__peek = this.tab === "office"; return _rt.call(this, f); }; }
// buying an item: fly the camera there and celebrate
{ const _b = buyOffice; buyOffice = function (id) { const r = _b(id); if (r && r.ok) setTimeout(() => { try { const im = OS[id]; if (im && UI.sc) { UI.sc.jumpTo(im.x + im.width / 2, im.y + im.height / 2, 1.5); for (let i = 0; i < 8; i++) UI.sc.spawnPart('spark', im.x + rnd(0, im.width), im.y + rnd(0, im.height), rnd(-30, 30), rnd(-50, -10), .8, .8, 21000); } confetti(24); sfx('coin'); } catch (e) { } }, 900); return r; }; }

// ---- drawing: rooftops, entrance, scaffolding
const CV = {};
function drawRoofDeck(c, W, H, lv) {
  const R = (x, y, w, h, col) => RC(c, x, y, w, h, col);
  for (let i = 0; i < 3; i++) { const x = 8 + i * 26; R(x, 8, 22, 15, '#9aa3b0'); R(x, 8, 22, 3, '#c8ced8'); ELL(c, x + 11, 17, 5, 5, '#5b6470'); ELL(c, x + 11, 17, 2, 2, '#2a2e38'); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = W - 12 - (i + 1) * 26, y = 8 + j * 19; R(x, y, 24, 16, '#1d3b6b'); R(x, y, 24, 1, '#7aa8e0'); R(x + 8, y, 1, 16, '#4a78b8'); R(x + 16, y, 1, 16, '#4a78b8'); R(x, y + 8, 24, 1, '#4a78b8'); }
  R(W - 8, 4, 2, 22, '#ddd'); R(W - 6, 4, 10, 6, '#ffd24a');
  if (lv >= 3) { const gy = H - 44; R(8, gy, W * .46, 34, '#2f7d3a'); for (let i = 0; i < 26; i++) { R(10 + (i * 37) % (W * .44), gy + 2 + (i * 13) % 30, 2, 2, i % 3 ? '#4fae5a' : '#f08a8a'); }
    for (let i = 0; i < 4; i++) { ELL(c, 24 + i * 38, gy + 14, 11, 10, '#3f9a4a'); ELL(c, 24 + i * 38, gy + 12, 7, 6, '#58c066'); }
    for (let i = 0; i < 3; i++) { R(W * .5 + i * 24, H - 30, 16, 5, '#e8a030'); R(W * .5 + i * 24 + 2, H - 36, 4, 7, '#c07820'); }
    R(W * .55, H * .42, 64, 32, '#7ab0cc'); R(W * .55 + 2, H * .42 + 2, 60, 28, '#a8dcf0'); for (let i = 0; i < 4; i++) R(W * .55 + 8 + i * 15, H * .42 + 2, 6, 28, 'rgba(255,255,255,.35)'); }
  if (lv >= 4) { c.strokeStyle = '#ffd24a'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); c.strokeStyle = '#fff2b0'; c.lineWidth = 1; c.strokeRect(5, 5, W - 10, H - 10);
    const sx = W / 2 - 52, sy = H / 2 - 12; R(sx, sy, 104, 26, '#0d223e'); R(sx, sy, 104, 2, '#ffd24a'); R(sx, sy + 24, 104, 2, '#ffd24a'); c.fillStyle = '#ffd24a'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POStown', W / 2, sy + 14);
    ELL(c, W - 26, H - 26, 10, 7, '#f0f0f0'); R(W - 27, H - 26, 2, 10, '#999'); ELL(c, 20, H - 22, 4, 4, '#ff4a4a'); }
}
function ensureTex(sc, key, w, h, fn) { if (sc.textures.exists(key)) return; const cv = sc.textures.createCanvas(key, Math.max(2, Math.round(w)), Math.max(2, Math.round(h))), ctx = cv.getContext(); ctx.imageSmoothingEnabled = false; fn(ctx, cv.width, cv.height); cv.refresh(); }
function syncCampus() {
  const sc = UI.sc; if (!sc || !sc.bviews || !SIM.biz || !SIM.biz.campus) return; const C = CAMP();
  Object.keys(CAMP_B).forEach(id => { const v = sc.bviews[id]; if (!v) return; const lv = campLv(id), st = CV[id] || (CV[id] = { lv: 0, objs: [], scaf: null });
    if (st.lv !== lv) { st.objs.forEach(o => o.destroy()); st.objs = []; st.lv = lv;
      if (lv >= 2) { const src = sc.textures.get('roof_' + id).getSourceImage(), W = src.width, H = src.height, key = `deck_${id}_${lv}`; ensureTex(sc, key, W, H, (c, w, h) => drawRoofDeck(c, w, h, lv)); const im = sc.add.image(v.roof.x, v.roof.y, key).setOrigin(0).setDepth(v.roof.depth + .3); im.setScale(v.roof.scaleX, v.roof.scaleY); im.isDeck = true; st.objs.push(im); }
      if (lv >= 3) { ensureTex(sc, 'planter', 16, 22, (c) => { RC(c, 3, 12, 10, 9, '#8a5a3a'); RC(c, 3, 12, 10, 2, '#a87850'); ELL(c, 8, 8, 7, 7, '#2f8a3a'); ELL(c, 7, 6, 4, 4, '#58c066'); }); [-34, 34].forEach(dx => { const p = sc.add.image(v.door.x + dx, v.door.y + 16, 'planter').setOrigin(.5, 1).setDepth(v.fac.depth + .6).setScale(1.5); st.objs.push(p); }); }
      if (lv >= 2) { ensureTex(sc, 'carpet', 28, 44, (c) => { RC(c, 0, 0, 28, 44, '#a8323a'); RC(c, 2, 0, 24, 44, '#c8454e'); RC(c, 0, 0, 2, 44, '#ffd24a'); RC(c, 26, 0, 2, 44, '#ffd24a'); }); const cp = sc.add.image(v.door.x, v.door.y + 2, 'carpet').setOrigin(.5, 0).setDepth(2.5).setScale(1.2); st.objs.push(cp); }
      if (lv >= 4) { const fl = sc.add.text(v.door.x + 54, v.door.y - 56, '🚩', { fontSize: '20px' }).setOrigin(.5).setDepth(v.fac.depth + .8); st.objs.push(fl); const lg = mkText(sc, '★ POStown ★', 7, '#ffd24a', '#1a2030', true); lg.setPosition(v.door.x, v.door.y - 32).setDepth(9002); st.objs.push(lg); } }
    const B = C.bld[id]; if (B && !st.scaf) { const w = v.b.w * TILE, h = v.b.h * TILE; ensureTex(sc, `scaf_${id}`, w, h, (c, ww, hh) => { c.strokeStyle = '#9a6a3a'; c.lineWidth = 3; for (let x = 6; x < ww; x += 40) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x, hh - 2); c.stroke(); } for (let y = 12; y < hh; y += 30) { c.beginPath(); c.moveTo(2, y); c.lineTo(ww - 2, y); c.stroke(); } c.strokeStyle = '#d8b06a'; c.lineWidth = 1; for (let x = 6; x < ww - 40; x += 40) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x + 40, 42); c.stroke(); } c.fillStyle = 'rgba(40,60,90,.18)'; c.fillRect(0, 0, ww, hh); });
      st.scaf = sc.add.image(v.b.x * TILE, v.b.y * TILE, `scaf_${id}`).setOrigin(0).setDepth(9500).setAlpha(.9); }
    else if (!B && st.scaf) { st.scaf.destroy(); st.scaf = null; }
    if (st.scaf && Math.random() < .5) sc.spawnPart('puff', v.b.x * TILE + rnd(0, v.b.w * TILE), (v.b.y + v.b.h) * TILE - 4, rnd(-8, 8), rnd(-22, -8), 1.4, .8, 21000); });
}
setInterval(() => { try { syncCampus(); } catch (e) { } }, 600);
// roof decks follow the roof's fade; at night buildings and items glow
{ const _ub = TownScene.prototype.updateBuildings; TownScene.prototype.updateBuildings = function (vm, dt) { _ub.call(this, vm, dt); Object.keys(CV).forEach(id => { const v = this.bviews[id], st = CV[id]; if (!v) return; st.objs.forEach(o => { if (o.isDeck) { o.setAlpha(v.rv); o.setVisible(v.rv > .02); } }); }); }; }
{ const _ul = TownScene.prototype.updateLighting; TownScene.prototype.updateLighting = function (vm, dt) {
    const night = (function (s) { return s.night || 0; })(this);
    if (night > .08 && SIM.biz && SIM.biz.campus) { Object.keys(CAMP_B).forEach(id => { const v = this.bviews[id], lv = campLv(id); if (!v || lv < 2) return;
        this.addLight(v.center.x, v.center.y - 10, 90 + lv * 30, [255, 224, 170], (.18 + lv * .1) * night);
        if (lv >= 3) { this.addLight(v.door.x - 34, v.door.y + 4, 36, [120, 255, 150], .4 * night); this.addLight(v.door.x + 34, v.door.y + 4, 36, [120, 255, 150], .4 * night); }
        if (lv >= 4) { const p = (Math.sin(vm * 2.2) + 1) / 2; this.addLight(v.center.x + v.b.w * 12, v.center.y + v.b.h * 10, 40, [255, 60, 60], (.3 + .5 * p) * night); this.addLight(v.door.x, v.door.y - 20, 80, [255, 210, 90], .45 * night); } });
      OFFICE.forEach(o => { const im = OS[o.id]; if (!im || !SIM.office[o.id]) return; const g = o.g === 'fun' ? [255, 150, 230] : o.g === 'work' ? [120, 190, 255] : [255, 214, 120]; this.addLight(im.x + im.width / 2, im.y + im.height / 2, 34 + Math.min(40, im.width / 2), g, .5 * night); }); }
    return _ul.call(this, vm, dt); }; }
// life on the campus: steam, sparks, sales-bell rings
setInterval(() => { try { const sc = UI.sc; if (!sc || !SIM.office || SIM.paused) return; OFFICE.forEach(o => { const im = OS[o.id]; if (!im || !SIM.office[o.id] || Math.random() > .35) return; const id = o.id, cx = im.x + im.width / 2, top = im.y + 4;
    if (/^coffee|truck|kitchen|fribar/.test(id)) sc.spawnPart('puff', cx + rnd(-6, 6), top, rnd(-4, 4), rnd(-18, -8), 1.6, .7, 21000, .55);
    else if (/^kart|lab|arcade|games|heli/.test(id)) sc.spawnPart('spark', cx + rnd(-10, 10), top + rnd(0, 14), rnd(-20, 20), rnd(-40, -10), .6, .8, 21000);
    else if (/^pond|gym2/.test(id)) sc.spawnPart('puff', cx + rnd(-8, 8), top + 10, 0, -6, 1.2, .5, 21000, .35); }); } catch (e) { } }, 1400);
