// ===== Office upgrades (Org tab) and scroll-position fix =====
const OFFICE = [
  { id: 'coffee', ic: '☕', n: 'Barista coffee machine', cost: 4, run: 0, eng: .5, d: 'Better coffee, happier mornings' },
  { id: 'dog', ic: '🐕', n: 'Office dog', cost: 1, run: .5, eng: .4, stress: -.2, d: 'Stress melts away around a good boy' },
  { id: 'pool', ic: '🎱', n: 'Pool table', cost: 6, run: 0, eng: 1, rel: .3, d: 'People bond between matches' },
  { id: 'kitchen', ic: '🥗', n: 'Free healthy lunches', cost: 6, run: 4, eng: .8, cult: .15, stress: -.2, d: 'Fed teams are friendlier teams' },
  { id: 'bell', ic: '🔔', n: 'Sales bell and leaderboard wall', cost: 3, run: 0, kpi: { pipeline: .1 }, eng: .2, d: 'Every deal gets rung in' },
  { id: 'chairs', ic: '🪑', n: 'Ergonomic chairs and standing desks', cost: 14, run: 0, out: .03, stress: -.4, d: 'Better backs, steadier output' },
  { id: 'pods', ic: '🎧', n: 'Quiet focus pods', cost: 9, run: 0, out: .03, d: 'Deep work without interruptions' },
  { id: 'screens', ic: '📺', n: 'Live KPI dashboards on every wall', cost: 15, run: 0, out: .02, kpi: { strategy: .08 }, d: 'Everyone sees the numbers' },
  { id: 'meet', ic: '🎥', n: 'Meeting-room tech', cost: 10, run: 0, out: .02, rel: .2, d: 'Meetings that actually start on time' },
  { id: 'nap', ic: '😴', n: 'Nap and wellbeing room', cost: 10, run: 0, stress: -.8, d: 'A proper place to reset' },
  { id: 'games', ic: '🎮', n: 'Games room', cost: 18, run: 0, eng: 1.2, rel: .4, d: 'Friendly competition after lunch' },
  { id: 'train', ic: '🏫', n: 'Training room', cost: 20, run: 0, out: .02, eng: .2, kpi: { culture: .05 }, d: 'A proper space to learn' },
  { id: 'gym', ic: '🏋️', n: 'On-site gym', cost: 25, run: 2, eng: .9, stress: -.7, cult: .1, d: 'Fitter, calmer people' },
  { id: 'security', ic: '🔐', n: 'Security and resilience upgrade', cost: 18, run: 1, kpi: { platform: .06 }, d: 'Fewer nasty surprises' },
  { id: 'solar', ic: '☀️', n: 'Solar panels', cost: 35, run: -3, d: 'Saves about £3k a month on power' },
  { id: 'terrace', ic: '🌿', n: 'Rooftop terrace', cost: 40, run: 1, eng: 1, cult: .25, stress: -.3, d: 'The place everyone wants to be on a sunny day' }
];
SIM.office = {};
const _is7 = initSim; initSim = function () { _is7(); SIM.office = {}; };
const owned = () => OFFICE.filter(o => SIM.office && SIM.office[o.id]);
function officeEff() { const e = { eng: 0, stress: 0, out: 0, cult: 0, rel: 0, kpi: {} }; owned().forEach(o => { ['eng', 'stress', 'out', 'cult', 'rel'].forEach(k => { e[k] += o[k] || 0; }); Object.entries(o.kpi || {}).forEach(([k, v]) => { e.kpi[k] = (e.kpi[k] || 0) + v; }); }); return e; }
const officeRun = () => owned().reduce((s, o) => s + o.run, 0);
{ const _t = toolRunCost; toolRunCost = function () { return _t() + officeRun(); }; }
{ const _ef = enabF; enabF = function (a) { return _ef(a) * (1 + Math.min(.2, officeEff().out)); }; }
{ const _om = orgMinute; orgMinute = function () { _om(); if (!SIM.office || SIM.over || Math.floor(SIM.min / 30) === SIM._of) return; SIM._of = Math.floor(SIM.min / 30); const e = officeEff(), k = 1 / 48;
    SIM.agents.forEach(a => { if (!live(a)) return; if (e.eng && a.engage < 92) eng(a, e.eng * k); if (e.stress) mood(a, 'stress', e.stress * k); });
    if (e.cult) kpiAdd('culture', e.cult * k); Object.entries(e.kpi).forEach(([kk, v]) => kpiAdd(kk, v * k));
    if (e.rel && Math.random() < e.rel * k * 6) { const l = SIM.agents.filter(a => live(a)), a = pick(l), b = pick(l); if (a !== b) { adjust(a, b, 2); adjust(b, a, 2); } } }; }
function buyOffice(id) { const o = OFFICE.find(x => x.id === id); if (!o || SIM.office[id]) return { ok: false, msg: 'Already installed' }; if (SIM.fin.cash - o.cost < 300) return { ok: false, msg: 'Not enough cash headroom' };
  finInvest(`Office: ${o.n}`, o.cost); SIM.office[id] = SIM.min; const s = gm().stats; s.office = (s.office || 0) + 1; addXP(20, 'office upgrade'); toast(o.ic, `${o.n} installed`, o.d); emit('life', o.ic, `The office gets a new ${o.n.toLowerCase()}`, [], null, { big: true }); return { ok: true }; }
function effText(o) { const p = []; if (o.eng) p.push(`engagement +${o.eng}/day`); if (o.stress) p.push(`stress ${o.stress}/day`); if (o.out) p.push(`output +${Math.round(o.out * 100)}%`); if (o.cult) p.push(`culture +${o.cult}/day`); if (o.rel) p.push('friendships'); Object.entries(o.kpi || {}).forEach(([k, v]) => p.push(`${KPI_DEF[k].label.split(' ')[0]} +${v}/day`)); return p.join(' · '); }
function officeHTML() {
  const e = officeEff(), n = owned().length;
  return `<h3>🏢 Office upgrades · ${n}/${OFFICE.length}</h3><div class="sm mut" style="margin-bottom:6px">Perks cost money but lift morale, calm stress and improve output. Everyone benefits, in every building.${n ? ` <b>Active:</b> engagement +${e.eng.toFixed(1)}/day, stress ${e.stress.toFixed(1)}/day, output +${Math.round(Math.min(.2, e.out) * 100)}%${officeRun() ? `, running cost ${fmtK(officeRun())}/month` : ''}.` : ''}</div>` +
    `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:6px">` + OFFICE.map(o => { const has = SIM.office[o.id]; return `<div class="card" style="margin:0;${has ? 'border-color:#7be07a' : ''}"><div style="font-size:18px">${o.ic}</div><b class="sm">${o.n}</b><div class="sm mut" style="font-size:10.5px">${o.d}<br>${effText(o)}</div><button class="btn sm" style="margin-top:4px;width:100%" data-office="${o.id}" ${has ? 'disabled' : ''}>${has ? '✓ Installed' : `Buy · ${fmtK(o.cost)}${o.run > 0 ? ' + ' + fmtK(o.run) + '/mo' : o.run < 0 ? ' · saves ' + fmtK(-o.run) + '/mo' : ''}`}</button></div>`; }).join('') + '</div>';
}
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-office]'); if (t) { const r = buyOffice(t.dataset.office); if (!r.ok) toast('⚠️', 'Can’t do that', r.msg, 'bad'); this.renderTab(true); return; } return _bc.call(this, e); }; }
ACH.push(['perk3', '🎱', 'Fun Place to Work', 'Install 3 office upgrades', g => (g.stats.office || 0) >= 3, 80], ['perk8', '🏙', 'Dream Campus', 'Install 8 office upgrades', g => (g.stats.office || 0) >= 8, 200], ['perkall', '👑', 'Best Office in Britain', 'Install every upgrade', () => owned().length === OFFICE.length, 400]);
QPOOL.push({ id: 'officeq', t: 'Upgrade the office (🏢 Org)', key: 'office', goal: 1, xp: 35 });
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.office = SIM.office; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; };
  const _ap = applySave; applySave = function (S) { _ap(S); SIM.office = S.office || {}; }; }
// ---- keep scroll position when panels refresh
{ const keep = (name, sel, keyOf) => { const f = UI[name]; UI[name] = function (a) { const el = $(sel), st = el ? el.scrollTop : 0, key = keyOf.call(this); const same = this['_k_' + name] === key; this['_k_' + name] = key; const r = f.call(this, a); if (el && same && el.scrollTop !== st) el.scrollTop = st; return r; }; };
  keep('renderTab', '#tabbody', function () { return this.tab; }); keep('renderRight', '#right', function () { return SIM.selected; }); }
// ---- draw purchased items on the map
// slot: [building, tileX, tileY, widthInTiles]
const SLOT = {
  pool: ['sales', 2, 6, 2], coffee: ['hq', 5, 1, 1], dog: ['eng', 3, 1, 1], kitchen: ['hq', 6, 1, 1], bell: ['sales', 1, 5, 1], chairs: ['eng', 1, 5, 1], pods: ['eng', 2, 6, 2], screens: ['hq', 7, 1, 1],
  meet: ['hq', 4, 5, 1], nap: ['eng', 5, 6, 1], games: ['sales', 5, 6, 2], train: ['eng', 7, 6, 1], gym: ['sales', 1, 4, 1], security: ['eng', 1, 4, 1], solar: ['eng', 4, 6, 1], terrace: ['sales', 7, 6, 1]
};
const RC = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const ART = {
  pool: c => { RC(c, 2, 4, 60, 22, '#5a3a22'); RC(c, 4, 6, 56, 18, '#2f8a58'); RC(c, 4, 6, 56, 2, '#3aa06a'); [[3, 4], [59, 4], [3, 24], [59, 24], [31, 4], [31, 24]].forEach(([x, y]) => RC(c, x - 1, y - 1, 3, 3, '#111')); RC(c, 20, 14, 3, 3, '#fff'); RC(c, 40, 12, 3, 3, '#d33'); RC(c, 44, 15, 3, 3, '#e8c020'); RC(c, 38, 17, 3, 3, '#2a5ad8'); RC(c, 8, 27, 48, 2, '#c9a064'); },
  coffee: c => { RC(c, 4, 6, 24, 20, '#2a2e38'); RC(c, 6, 8, 20, 6, '#9aa0ac'); RC(c, 8, 16, 6, 8, '#e8e0d0'); RC(c, 18, 16, 6, 8, '#e8e0d0'); RC(c, 10, 14, 2, 2, '#ff6a3a'); RC(c, 8, 26, 16, 2, '#111'); },
  dog: c => { RC(c, 9, 14, 14, 9, '#c8924a'); RC(c, 19, 10, 8, 8, '#c8924a'); RC(c, 25, 12, 3, 3, '#7a4a20'); RC(c, 20, 9, 2, 4, '#7a4a20'); RC(c, 22, 12, 1, 1, '#111'); RC(c, 7, 13, 3, 2, '#c8924a'); RC(c, 10, 22, 3, 4, '#a8742e'); RC(c, 19, 22, 3, 4, '#a8742e'); RC(c, 5, 24, 22, 4, '#c0392b'); },
  kitchen: c => { RC(c, 3, 10, 26, 14, '#e8e0d0'); RC(c, 3, 8, 26, 3, '#b0b8c8'); RC(c, 6, 4, 6, 6, '#8ad06a'); RC(c, 14, 3, 6, 7, '#e8503a'); RC(c, 22, 5, 5, 5, '#f0c030'); RC(c, 3, 24, 26, 2, '#8a8e98'); },
  bell: c => { RC(c, 10, 22, 12, 4, '#6a4a2a'); RC(c, 12, 12, 8, 10, '#e8c020'); RC(c, 14, 8, 4, 5, '#f4d850'); RC(c, 15, 6, 2, 2, '#c8a010'); RC(c, 3, 2, 26, 6, '#1e2230'); RC(c, 5, 4, 8, 1, '#7be07a'); RC(c, 5, 6, 14, 1, '#5a8af0'); },
  chairs: c => { RC(c, 6, 14, 20, 4, '#9aa0ac'); RC(c, 8, 18, 2, 8, '#6a7080'); RC(c, 22, 18, 2, 8, '#6a7080'); RC(c, 10, 8, 12, 5, '#2a2e38'); RC(c, 11, 2, 10, 7, '#3a4254'); RC(c, 14, 22, 4, 4, '#2a2e38'); },
  pods: c => { RC(c, 4, 6, 24, 20, '#3d4a6a'); RC(c, 6, 8, 20, 14, '#5a7ad8'); RC(c, 6, 8, 20, 2, '#7a9af0'); RC(c, 36, 6, 24, 20, '#3d4a6a'); RC(c, 38, 8, 20, 14, '#5a7ad8'); RC(c, 38, 8, 20, 2, '#7a9af0'); RC(c, 14, 14, 4, 4, '#fff'); RC(c, 46, 14, 4, 4, '#fff'); },
  screens: c => { RC(c, 3, 4, 26, 16, '#1e2230'); RC(c, 5, 6, 22, 12, '#2a4a7a'); for (let i = 0; i < 5; i++) RC(c, 7 + i * 4, 16 - i * 2 - 2, 2, 2 + i * 2, '#7be07a'); RC(c, 14, 20, 4, 4, '#555'); },
  meet: c => { RC(c, 4, 4, 24, 14, '#f4f4f0'); RC(c, 4, 4, 24, 2, '#8a8e98'); RC(c, 8, 8, 16, 2, '#5a7ad8'); RC(c, 8, 12, 10, 2, '#e87a5a'); RC(c, 12, 20, 8, 6, '#2a2e38'); RC(c, 14, 18, 4, 3, '#111'); RC(c, 15, 19, 2, 1, '#9fd3e6'); },
  nap: c => { RC(c, 3, 8, 26, 16, '#6a4a8a'); RC(c, 3, 8, 26, 4, '#8a6aaa'); RC(c, 5, 10, 10, 6, '#f4f0e8'); RC(c, 3, 24, 3, 3, '#4a3060'); RC(c, 26, 24, 3, 3, '#4a3060'); RC(c, 20, 14, 6, 2, '#b8a0d8'); },
  games: c => { RC(c, 2, 6, 14, 20, '#c0392b'); RC(c, 4, 8, 10, 8, '#1e2230'); RC(c, 5, 9, 8, 6, '#5ad0f0'); RC(c, 6, 18, 6, 2, '#f4d850'); RC(c, 20, 10, 30, 14, '#2a2e38'); RC(c, 22, 6, 26, 6, '#1e2230'); RC(c, 24, 7, 22, 4, '#7a5ae0'); RC(c, 26, 16, 4, 4, '#e8503a'); RC(c, 40, 16, 4, 4, '#3aa8e8'); RC(c, 54, 12, 6, 12, '#d98a3a'); },
  train: c => { RC(c, 3, 3, 26, 16, '#f4f4f0'); RC(c, 3, 3, 26, 2, '#5a6270'); RC(c, 6, 8, 12, 1, '#2a4a7a'); RC(c, 6, 11, 18, 1, '#2a4a7a'); RC(c, 6, 14, 8, 1, '#c0392b'); RC(c, 6, 21, 20, 5, '#8a6a3a'); },
  gym: c => { RC(c, 4, 22, 24, 4, '#2a2e38'); RC(c, 6, 18, 20, 3, '#9aa0ac'); RC(c, 3, 14, 4, 10, '#c0392b'); RC(c, 25, 14, 4, 10, '#c0392b'); RC(c, 6, 8, 20, 3, '#6a7080'); RC(c, 10, 11, 2, 8, '#6a7080'); RC(c, 20, 11, 2, 8, '#6a7080'); },
  security: c => { RC(c, 6, 3, 20, 24, '#2a2e38'); for (let i = 0; i < 5; i++) { RC(c, 8, 5 + i * 4, 16, 3, '#3a404e'); RC(c, 20, 6 + i * 4, 2, 1, i % 2 ? '#7be07a' : '#ff5a4a'); } RC(c, 14, 4, 4, 1, '#5ad0f0'); },
  solar: c => { RC(c, 3, 6, 26, 16, '#1e3a78'); for (let i = 1; i < 4; i++) RC(c, 3 + i * 6.5, 6, 1, 16, '#5a7ad8'); RC(c, 3, 13, 26, 1, '#5a7ad8'); RC(c, 3, 6, 26, 2, '#3a5aa8'); RC(c, 14, 22, 4, 5, '#6a7080'); },
  terrace: c => { RC(c, 2, 14, 28, 12, '#c9a064'); RC(c, 4, 16, 24, 2, '#a8844a'); RC(c, 6, 4, 8, 10, '#4f9a48'); RC(c, 18, 2, 10, 12, '#5fb058'); RC(c, 8, 14, 4, 3, '#b86a44'); RC(c, 20, 14, 4, 3, '#b86a44'); RC(c, 14, 18, 4, 6, '#e8e0d0'); }
};
const OS = {};
function syncOffice() {
  const sc = UI.sc; if (!sc || !sc.textures || !SIM.office) return;
  OFFICE.forEach(o => { const have = OS[o.id], want = !!SIM.office[o.id];
    if (have && !want) { have.destroy(); delete OS[o.id]; }
    if (want && !have && SLOT[o.id] && ART[o.id]) { const [bid, tx, ty, w] = SLOT[o.id], b = BUILDINGS[bid], key = 'of_' + o.id;
      if (!sc.textures.exists(key)) { const cv = sc.textures.createCanvas(key, w * TILE, TILE), ctx = cv.getContext(); ctx.imageSmoothingEnabled = false; ART[o.id](ctx); cv.refresh(); }
      const x = (b.x + tx) * TILE, y = (b.y + ty) * TILE; const im = sc.add.image(x, y, key).setOrigin(0).setDepth(y + TILE - 1); OS[o.id] = im;
      sc.tweens.add({ targets: im, alpha: { from: 0, to: 1 }, duration: 600 }); } });
}
setInterval(() => { try { syncOffice(); } catch (e) { } }, 700);
