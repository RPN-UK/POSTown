// ===== Office 2: tiers, big-ticket and fun items, campus placement, and agents who actually use them =====
// Each item can give a passive daily lift (office.js) and a per-use lift when someone takes a break there:
//   use = { k: kind, m: [minMins, maxMins], eng, st (stress change), zone (minutes of "in the zone" = +25% output), kpi (their own KPI), who (roles that get 2.5x), vb (label) }
const U = (k, m0, m1, o) => Object.assign({ k, m: [m0, m1] }, o);
const patch = (id, o) => Object.assign(OFFICE.find(x => x.id === id), o);
patch('coffee', { g: 'fun', sp: 'coffee', use: U('food', 6, 10, { eng: 1.2, zone: 40, kpi: .05, vb: 'grabbing a barista coffee' }) });
patch('dog', { g: 'fun', sp: 'L', use: U('rest', 6, 12, { eng: 1, st: -4, zone: 20, kpi: .03, vb: 'playing with the office dog' }) });
patch('pool', { g: 'fun', fp: [2, 1], use: U('social', 10, 18, { eng: 2, st: -2, zone: 30, kpi: .05, vb: 'playing pool' }) });
patch('kitchen', { g: 'fun', sp: 'L', use: U('food', 15, 25, { eng: 2, st: -3, zone: 60, kpi: .08, vb: 'having a free healthy lunch' }) });
patch('bell', { g: 'work', sp: 'S', use: U('work', 3, 6, { eng: 1.5, zone: 30, kpi: .15, who: ['pipeline', 'brand'], vb: 'ringing the sales bell' }) });
patch('chairs', { g: 'work' });
patch('pods', { g: 'work', sp: 'I', use: U('focus', 25, 45, { eng: .5, st: -2, zone: 70, kpi: .2, vb: 'deep work in a focus pod' }) });
patch('screens', { g: 'work', sp: 'S', use: U('work', 4, 8, { zone: 25, kpi: .12, vb: 'checking the KPI wall' }) });
patch('meet', { g: 'work', sp: 'I', use: U('social', 10, 18, { eng: .5, zone: 30, kpi: .12, vb: 'in the smart meeting room' }) });
patch('nap', { g: 'fun', fp: [1, 1], use: U('rest', 15, 25, { eng: 1.5, st: -9, zone: 50, vb: 'napping in the wellbeing room' }) });
patch('games', { g: 'fun', fp: [2, 1], use: U('fun', 12, 20, { eng: 3, st: -3, zone: 40, vb: 'in the games room' }) });
patch('train', { g: 'work', sp: 'I', use: U('focus', 20, 35, { eng: .5, zone: 60, kpi: .25, vb: 'on a training course' }) });
patch('gym', { g: 'fun', fp: [1, 1], use: U('fun', 20, 30, { eng: 1.5, st: -6, zone: 70, vb: 'working out' }) });
patch('security', { g: 'work' }); patch('solar', { g: 'work' });
patch('terrace', { g: 'fun', fp: [1, 1], use: U('rest', 12, 20, { eng: 2.5, st: -4, zone: 50, vb: 'out on the rooftop terrace' }) });
// id, icon, name, cost £k, running £k/mo, extra fields
const mk = (id, ic, n, cost, run, o) => OFFICE.push(Object.assign({ id, ic, n, cost, run }, o));
// ---- tier 2 and 3 upgrades (need the previous level)
mk('coffee2', '☕', 'Café bar and roastery', 30, 2, { lv: 2, req: 'coffee', g: 'fun', fp: [2, 2], eng: .6, out_: 0, d: 'A proper café for the whole campus', use: U('food', 8, 14, { eng: 2, zone: 55, kpi: .08, vb: 'at the café bar' }) });
mk('coffee3', '🍽️', 'Executive restaurant and chef', 160, 12, { lv: 3, req: 'coffee2', g: 'fun', fp: [3, 2], eng: 1, cult: .2, stress: -.3, out_: 0, d: 'A chef, a menu, and a queue at lunchtime', use: U('food', 20, 35, { eng: 3, st: -5, zone: 90, kpi: .15, vb: 'having lunch in the restaurant' }) });
mk('bell2', '📈', 'Trading floor with big screens', 60, 2, { lv: 2, req: 'bell', g: 'work', fp: [2, 2], kpi: { pipeline: .5 }, d: 'Live deal flow on the wall', use: U('work', 5, 10, { eng: 1.5, zone: 45, kpi: .2, who: ['pipeline', 'brand'], vb: 'working the trading floor' }) });
mk('screens2', '🛰️', 'Mission control war room', 90, 2, { lv: 2, req: 'screens', g: 'work', fp: [2, 2], kpi: { strategy: .5 }, out_: 0, d: 'Every metric, every rival, one room', use: U('work', 8, 14, { zone: 50, kpi: .2, who: ['strategy', 'cash'], vb: 'in the war room' }) });
mk('train2', '🎓', 'Leadership academy', 120, 6, { lv: 2, req: 'train', g: 'work', fp: [2, 2], kpi: { culture: .3 }, eng: .3, d: 'Coaching that lifts everyone’s output', use: U('focus', 25, 40, { eng: 1, zone: 90, kpi: .3, vb: 'at the leadership academy' }) });
mk('security2', '🛡️', 'Security operations centre and data centre', 250, 10, { lv: 2, req: 'security', g: 'work', fp: [3, 2], kpi: { platform: .6 }, d: 'Resilience you can measure in uptime', use: U('work', 8, 14, { zone: 50, kpi: .25, who: ['platform'], vb: 'in the security operations centre' }) });
mk('gym2', '🧖', 'Spa and hydro pool', 180, 8, { lv: 2, req: 'gym', g: 'fun', fp: [3, 2], stress: -1, eng: .8, d: 'Calm people make fewer mistakes', use: U('rest', 20, 35, { eng: 2.5, st: -12, zone: 80, vb: 'at the spa' }) });
mk('terrace2', '🍸', 'Sky garden bar', 220, 8, { lv: 2, req: 'terrace', g: 'fun', fp: [3, 2], eng: 1.2, cult: .4, rel: .3, d: 'Sunset drinks and big ideas', use: U('social', 15, 28, { eng: 3, st: -5, zone: 60, kpi: .1, vb: 'at the sky garden bar' }) });
mk('games2', '🏆', 'Esports arena', 90, 5, { lv: 2, req: 'games', g: 'fun', fp: [3, 2], eng: 1.2, rel: .5, kpi: { product: .2 }, d: 'Tournament nights and team spirit', use: U('fun', 15, 25, { eng: 4, st: -4, zone: 50, kpi: .1, vb: 'in the esports arena' }) });
// ---- fun extras
mk('putting', '⛳', 'Putting green', 12, 0, { g: 'fun', fp: [3, 2], eng: .4, d: 'Closing deals, one putt at a time', use: U('fun', 8, 15, { eng: 2, st: -3, zone: 35, vb: 'practising their putting' }) });
mk('hoop', '🏀', 'Basketball court', 8, 0, { g: 'fun', fp: [3, 3], eng: .4, rel: .2, d: 'Lunchtime three-pointers', use: U('social', 12, 20, { eng: 2.5, st: -3, zone: 40, vb: 'shooting hoops' }) });
mk('truck', '🌮', 'Friday food truck', 6, 3, { g: 'fun', fp: [2, 1], eng: .5, d: 'Tacos on the car park', use: U('food', 10, 18, { eng: 2, zone: 40, vb: 'queuing at the food truck' }) });
mk('pond', '🐟', 'Koi pond and zen garden', 15, 0, { g: 'fun', fp: [3, 2], stress: -.5, d: 'The calmest place on the campus', use: U('rest', 8, 15, { eng: 1, st: -6, zone: 45, vb: 'feeding the koi' }) });
mk('fribar', '🍺', 'Friday social bar', 10, 2, { g: 'fun', fp: [2, 1], eng: .6, rel: .4, d: 'Where the week gets debriefed', use: U('social', 12, 22, { eng: 3, st: -4, zone: 25, vb: 'at the Friday social bar' }) });
mk('arcade', '🕹️', 'Arcade corner', 12, 0, { g: 'fun', fp: [2, 2], eng: .5, rel: .2, d: 'High scores and bragging rights', use: U('fun', 8, 15, { eng: 2.5, st: -2, zone: 35, vb: 'beating the high score' }) });
mk('hammock', '🛌', 'Hammock grove', 5, 0, { g: 'fun', fp: [2, 1], stress: -.4, d: 'Ideas arrive horizontally', use: U('rest', 10, 18, { eng: 1, st: -5, zone: 40, vb: 'swinging in a hammock' }) });
mk('hives', '🐝', 'Rooftop beehives', 6, 0, { g: 'fun', fp: [1, 1], cult: .1, eng: .2, d: 'Honey with the company name on it', use: U('rest', 6, 10, { eng: 1, st: -2, zone: 25, vb: 'checking the bees' }) });
mk('statue', '🗿', 'Company mascot statue', 20, 0, { g: 'fun', fp: [1, 1], kpi: { brand: .2 }, cult: .1, d: 'Everyone takes a photo with it', use: U('social', 3, 6, { eng: 1.5, zone: 20, kpi: .06, vb: 'posing with the mascot' }) });
// ---- big-ticket investments (£100k and up)
mk('kart', '🏎️', 'Go-kart track', 150, 4, { g: 'big', fp: [5, 3], eng: 1.2, rel: .6, cult: .2, d: 'Team days that people talk about for years', use: U('fun', 18, 30, { eng: 4, st: -6, zone: 70, kpi: .1, vb: 'racing go-karts' }) });
mk('lab', '🔬', 'Innovation lab', 300, 8, { g: 'big', fp: [3, 2], kpi: { product: .6 }, out_: 0, d: 'Prototype anything in a day', use: U('focus', 20, 35, { eng: 1.5, zone: 90, kpi: .3, who: ['product', 'platform'], vb: 'prototyping in the innovation lab' }) });
mk('hub', '🛎️', 'Customer success hub', 200, 6, { g: 'big', fp: [4, 2], kpi: { nps: .6, pipeline: .2 }, d: 'A team that fixes problems before merchants notice', use: U('work', 8, 14, { eng: 1, zone: 60, kpi: .25, who: ['nps', 'pipeline'], vb: 'in the customer success hub' }) });
mk('heli', '🚁', 'Helipad', 500, 6, { g: 'big', fp: [3, 3], kpi: { brand: .8, strategy: .2 }, eng: .5, d: 'Investors, press and bragging rights', use: U('social', 6, 12, { eng: 3, zone: 45, kpi: .15, vb: 'watching the helicopter land' }) });
OFFICE.forEach(o => { if (o.out_ !== undefined) { delete o.out_; } });
OFFICE.forEach(o => { if (o.cost >= 80) o.g = 'big'; });
// the academy lifts output through enablement: tiers add a bit of real productivity
Object.assign(OFFICE.find(x => x.id === 'train2'), { outBoost: .04 }); Object.assign(OFFICE.find(x => x.id === 'lab'), { outBoost: .02 }); Object.assign(OFFICE.find(x => x.id === 'hub'), { outBoost: .02 }); Object.assign(OFFICE.find(x => x.id === 'coffee3'), { outBoost: .02 }); Object.assign(OFFICE.find(x => x.id === 'kart'), { outBoost: .02 });
{ const _oe = officeEff; officeEff = function () { const e = _oe(); owned().forEach(o => { if (o.outBoost) e.out += o.outBoost; }); return e; }; }
// ---- state
SIM.opos = {}; SIM.ouse = { n: 0, zone: 0, per: {}, last: {} };
const _isO2 = initSim; initSim = function () { _isO2(); SIM.opos = {}; SIM.ouse = { n: 0, zone: 0, per: {}, last: {} }; };
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S0 = JSON.parse(localStorage.getItem(SAVE_KEY)); S0.opos = SIM.opos; S0.ouse = SIM.ouse; localStorage.setItem(SAVE_KEY, JSON.stringify(S0)); } catch (e) { } return ok; };
  const _ap = applySave; applySave = function (S0) { _ap(S0); SIM.opos = S0.opos || {}; SIM.ouse = Object.assign({ n: 0, zone: 0, per: {}, last: {} }, S0.ouse || {}); }; }
// ---- campus placement
const ZONES = [[28, 1, 38, 10], [0, 0, 8, 9], [0, 18, 10, 22], [12, 18, 20, 22]];
const inB = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
function occSet() { const s = new Set(); OFFICE.forEach(o => { const p = o.fp && SIM.office[o.id] && SIM.opos[o.id]; if (p) for (let y = p[1]; y < p[1] + o.fp[1]; y++) for (let x = p[0]; x < p[0] + o.fp[0]; x++) s.add(x + ',' + y); }); return s; }
function autoPlace(o) {
  const [w, h] = o.fp, O = occSet(), tileOk = (x, y) => inB(x, y) && !NAV.blocked[y][x] && !O.has(x + ',' + y) && NAV.grid[y][x] !== 'r' && NAV.grid[y][x] !== 'k' && NAV.grid[y][x] !== 'p';
  for (const [x1, y1, x2, y2] of ZONES) for (let y = y1; y + h - 1 <= y2; y++) for (let x = x1; x + w - 1 <= x2; x++) {
    let ok = true; for (let j = 0; j < h && ok; j++) for (let i = 0; i < w; i++) if (!tileOk(x + i, y + j)) { ok = false; break; }
    if (!ok) continue; for (let j = -1; j <= h && ok; j++) for (let i = -1; i <= w; i++) if (O.has((x + i) + ',' + (y + j))) { ok = false; break; }
    if (!ok) continue;
    const cands = [[x + (w >> 1), y + h], [x - 1, y + (h >> 1)], [x + w, y + (h >> 1)], [x + (w >> 1), y - 1]]; const u = cands.find(([ux, uy]) => tileOk(ux, uy)); if (!u) continue;
    const p = findPath(27, 5, u[0], u[1]); if (!p) continue;
    return [x, y, u[0], u[1]];
  }
  return null;
}
// ---- buying
function buyOffice(id) { const o = OFFICE.find(x => x.id === id); if (!o || SIM.office[id]) return { ok: false, msg: 'Already installed' };
  if (o.req && !SIM.office[o.req]) return { ok: false, msg: `Needs ${OFFICE.find(x => x.id === o.req).n} first` };
  if (SIM.fin.cash - o.cost < (o.cost >= 100 ? 800 : 300)) return { ok: false, msg: 'Not enough cash headroom' };
  if (o.fp) { const p = SIM.opos[id] || autoPlace(o); if (!p) return { ok: false, msg: 'No space left on the campus' }; SIM.opos[id] = p; }
  finInvest(`Office: ${o.n}`, o.cost); SIM.office[id] = SIM.min; const s = gm().stats; s.office = (s.office || 0) + 1; if (o.cost >= 100) s.bigOffice = (s.bigOffice || 0) + 1;
  addXP(Math.min(150, 20 + Math.round(o.cost / 5)), 'office upgrade'); toast(o.ic, `${o.n} installed`, o.d); emit('life', o.ic, `The campus gets a new ${o.n.toLowerCase()}`, [], null, { big: true }); return { ok: true }; }
// ---- drawing (1 unit = 1 screen pixel, a tile is 32)
const EM = (c, ic, x, y, s) => { c.font = s + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ic, x, y); };
const ELL = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const PAV = (wall, roof, ic) => (c, w, h) => { const W = w * 32, H = h * 32; RC(c, 2, H * .34, W - 4, H * .66 - 2, wall); RC(c, 0, H * .1, W, H * .26, roof); RC(c, 0, H * .1, W, 2, 'rgba(255,255,255,.5)'); RC(c, W / 2 - 5, H - 15, 10, 13, '#2a2e38'); for (let x = 8; x < W - 14; x += Math.max(16, W / 4)) RC(c, x, H * .5, 8, 7, '#9fd3e6'); EM(c, ic, W / 2, H * .22, Math.min(26, H * .46)); };
Object.assign(ART, {
  coffee2: PAV('#e8dcc8', '#7a4a2a', '☕'), coffee3: PAV('#f2ece0', '#8a2a2a', '🍽️'), bell2: PAV('#dfe6f2', '#2a4a7a', '📈'), screens2: PAV('#cfd6e4', '#2a3550', '🛰️'), train2: PAV('#ece4d4', '#5a3d5e', '🎓'),
  security2: PAV('#cfd4dc', '#2a2e38', '🛡️'), gym2: PAV('#dff0f2', '#2a8aa8', '🧖'), terrace2: PAV('#f0e4d0', '#3a8a4a', '🍸'), games2: PAV('#dcd2f0', '#4a2a8a', '🏆'), arcade: PAV('#e0d0f0', '#c0392b', '🕹️'),
  lab: PAV('#e6f0ee', '#2a8a7a', '🔬'), hub: PAV('#e6ecf6', '#2f9aa8', '🛎️'), fribar: PAV('#f0dcc0', '#8a4a1a', '🍺'),
  putting: (c, w, h) => { const W = w * 32, H = h * 32; RC(c, 0, 0, W, H, '#3fae52'); for (let i = 0; i < W; i += 8) RC(c, i, 0, 4, H, '#47bb5b'); RC(c, 0, 0, W, 2, '#2a7a3a'); RC(c, 0, H - 2, W, 2, '#2a7a3a'); ELL(c, W * .7, H * .55, 3, 2, '#111'); RC(c, W * .7, H * .2, 1, H * .35, '#eee'); RC(c, W * .7 + 1, H * .2, 7, 4, '#e8503a'); ELL(c, W * .25, H * .7, 2, 2, '#fff'); },
  hoop: (c, w, h) => { const W = w * 32, H = h * 32; RC(c, 0, 0, W, H, '#c0723a'); RC(c, 2, 2, W - 4, H - 4, '#d48a4a'); RC(c, W / 2, 2, 1, H - 4, '#fff'); ELL(c, W / 2, H / 2, 8, 8, 'rgba(255,255,255,.0)'); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(W / 2, H / 2, 9, 0, 7); c.stroke(); RC(c, 4, H / 2 - 5, 2, 10, '#555'); RC(c, W - 6, H / 2 - 5, 2, 10, '#555'); RC(c, 6, H / 2 - 1, 4, 2, '#e8503a'); RC(c, W - 10, H / 2 - 1, 4, 2, '#e8503a'); EM(c, '🏀', W * .4, H * .5, 12); },
  truck: (c, w, h) => { const W = w * 32; RC(c, 2, 8, W - 4, 16, '#e8503a'); RC(c, 6, 10, W - 20, 7, '#9fd3e6'); RC(c, W - 14, 10, 9, 7, '#9fd3e6'); RC(c, 4, 4, W - 20, 5, '#f4d850'); for (let i = 4; i < W - 18; i += 8) RC(c, i, 4, 4, 5, '#fff'); ELL(c, 12, 25, 4, 4, '#111'); ELL(c, W - 12, 25, 4, 4, '#111'); EM(c, '🌮', W * .35, 20, 10); },
  pond: (c, w, h) => { const W = w * 32, H = h * 32; ELL(c, W / 2, H / 2, W / 2 - 1, H / 2 - 1, '#7a8a6a'); ELL(c, W / 2, H / 2, W / 2 - 4, H / 2 - 4, '#3a8ac0'); ELL(c, W / 2 - 4, H / 2 - 3, W / 4, H / 5, '#5aa8d8'); ELL(c, W * .62, H * .6, 5, 3, '#4aa860'); RC(c, W * .3, H * .5, 5, 2, '#f08a30'); RC(c, W * .5, H * .38, 4, 2, '#f4f0e8'); },
  hammock: (c, w, h) => { const W = w * 32; ELL(c, 6, 10, 6, 8, '#2f7a3a'); RC(c, 5, 14, 2, 14, '#6a4a2a'); ELL(c, W - 6, 10, 6, 8, '#2f7a3a'); RC(c, W - 7, 14, 2, 14, '#6a4a2a'); RC(c, 10, 17, W - 20, 3, '#e8a030'); RC(c, 12, 20, W - 24, 2, '#c07820'); },
  hives: c => { RC(c, 6, 14, 8, 10, '#f4d850'); RC(c, 6, 14, 8, 2, '#c8a010'); RC(c, 18, 14, 8, 10, '#e8c030'); RC(c, 18, 14, 8, 2, '#c8a010'); RC(c, 9, 20, 2, 2, '#111'); RC(c, 21, 20, 2, 2, '#111'); EM(c, '🐝', 16, 8, 10); },
  statue: c => { RC(c, 8, 20, 16, 8, '#8a8e98'); RC(c, 10, 18, 12, 3, '#a8acb8'); EM(c, '🗿', 16, 11, 20); },
  kart: (c, w, h) => { const W = w * 32, H = h * 32; ELL(c, W / 2, H / 2, W / 2 - 1, H / 2 - 1, '#c0392b'); ELL(c, W / 2, H / 2, W / 2 - 4, H / 2 - 4, '#4a4e58'); ELL(c, W / 2, H / 2, W / 2 - 22, H / 2 - 16, '#4f9a48'); c.strokeStyle = 'rgba(255,255,255,.6)'; c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.ellipse(W / 2, H / 2, W / 2 - 13, H / 2 - 10, 0, 0, 7); c.stroke(); c.setLineDash([]); RC(c, W / 2 - 14, H - 20, 2, 18, '#fff'); EM(c, '🏎️', W * .28, H * .78, 14); EM(c, '🏁', W * .72, H * .2, 12); },
  heli: (c, w, h) => { const W = w * 32, H = h * 32; RC(c, 2, 2, W - 4, H - 4, '#3a3f4a'); RC(c, 2, 2, W - 4, 2, '#f4d850'); RC(c, 2, H - 4, W - 4, 2, '#f4d850'); ELL(c, W / 2, H / 2, W / 2 - 8, H / 2 - 8, '#3a3f4a'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, H / 2, Math.min(W, H) / 2 - 8, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', W / 2, H / 2 + 2); }
});
// ---- sprites on the map (replaces office.js version: handles campus items and multi-tile sizes)
const OBL = {};
syncOffice = function () {
  const sc = UI.sc; if (!sc || !sc.textures || !SIM.office || !NAV.grid) return;
  OFFICE.forEach(o => { const have = OS[o.id], want = !!SIM.office[o.id];
    if (have && !want) { have.destroy(); delete OS[o.id]; (OBL[o.id] || []).forEach(([x, y]) => { NAV.blocked[y][x] = false; }); delete OBL[o.id]; }
    if (!want || have) return;
    const key = 'of2_' + o.id; let x, y, w, h, depthY;
    if (o.fp) { let p = SIM.opos[o.id]; if (!p) { p = autoPlace(o); if (!p) return; SIM.opos[o.id] = p; } [w, h] = o.fp; x = p[0] * TILE; y = p[1] * TILE; depthY = y + h * TILE - 1;
      const tiles = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) tiles.push([p[0] + i, p[1] + j]); tiles.forEach(([tx, ty]) => { NAV.blocked[ty][tx] = true; }); OBL[o.id] = tiles; }
    else if (SLOT[o.id] && ART[o.id]) { const [bid, tx, ty, ww] = SLOT[o.id], b = BUILDINGS[bid]; w = ww; h = 1; x = (b.x + tx) * TILE; y = (b.y + ty) * TILE; depthY = y + TILE - 1; }
    else return;
    if (!ART[o.id]) return;
    if (!sc.textures.exists(key)) { const cv = sc.textures.createCanvas(key, w * TILE, h * TILE), ctx = cv.getContext(); ctx.imageSmoothingEnabled = false; ART[o.id](ctx, w, h); cv.refresh(); }
    const im = sc.add.image(x, y, key).setOrigin(0).setDepth(depthY); OS[o.id] = im; sc.tweens.add({ targets: im, alpha: { from: 0, to: 1 }, duration: 600 }); });
};
// ---- agents use what you bought
const SPOT_OF = { hq: { coffee: 'coffee', L: 'sofa2', S: 'stand', I: 'idle' }, eng: { coffee: 'coffee', L: 'lounge', S: 'stand', I: 'idle' }, sales: { coffee: 'coffee', L: 'lounge', S: 'stand', I: 'idle' } };
function perkSpot(a, o) {
  if (o.fp) { const p = SIM.opos[o.id]; if (!p || NAV.blocked[p[3]][p[2]]) return null; const cx = p[0] + o.fp[0] / 2, cy = p[1] + o.fp[1] / 2, dx = cx - p[2] - .5, dy = cy - p[3] - .5; return { spot: { tx: p[2], ty: p[3], dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u') } }; }
  const sl = SLOT[o.id]; if (!sl) return null; const bid = sl[0]; const nm = (SPOT_OF[bid] || {})[o.sp]; if (!nm) return null; return { spot: spotOf(a, bid, nm), bid };
}
function perkTask(a, o) {
  const U0 = o.use, ps = perkSpot(a, o); if (!ps) return null; const ou = SIM.ouse;
  return { type: 'leisure', spot: ps.spot, anim: 'stand', label: `${U0.vb} (${o.n})`, why: `Taking a break at the ${o.n.toLowerCase()} you installed.`, cat: 'leisure', end: SIM.min + rnd(U0.m[0], U0.m[1]), prio: 0, bid: ps.bid,
    onArrive: () => { emote(a, U0.k === 'food' ? 'note' : 'spark'); if (U0.k === 'food') { a.holding = 'cup'; a.holdUntil = SIM.min + 20; } },
    onEnd: () => {
      eng(a, U0.eng || 1); if (U0.st) mood(a, 'stress', U0.st); a.fire = Math.max(a.fire || 0, SIM.min + (U0.zone || 30));
      const kg = (U0.kpi || .08) * (U0.who && U0.who.includes(a.kpiKey) ? 2.5 : 1); kpiAdd(a.kpiKey, kg); ou.kpi = (ou.kpi || 0) + kg; a.stats.perks = (a.stats.perks || 0) + 1;
      ou.n++; ou.zone += U0.zone || 30; const pr = ou.per[o.id] || (ou.per[o.id] = { n: 0, by: {} }); pr.n++; pr.by[a.id] = (pr.by[a.id] || 0) + 1;
      const last = (ou.last[o.id] || []).filter(x => SIM.min - x.min < 45 && x.id !== a.id); if (U0.k === 'social' || U0.k === 'fun') last.forEach(x => { const b = SIM.byId[x.id]; if (b && live(b)) { adjust(a, b, 2); adjust(b, a, 2); } });
      (ou.last[o.id] = (ou.last[o.id] || []).filter(x => SIM.min - x.min < 45)).push({ id: a.id, min: SIM.min });
      if (Math.random() < .3) emit('life', o.ic, `${a.name} (${a.role}) was ${U0.vb}`, [a.id], a.pos);
    } };
}
{ const _fx = flexTask; flexTask = function (a) {
  const own = owned().filter(o => o.use); if (own.length && a.flags.firstCoffee && !a.offsite && SIM.min - (a.flags.perkT || -999) > 70) {
    const e = a.engage / 100, st = a.mood.stress / 100, tod = SIM.tod(), p = Math.min(.55, .14 + .035 * own.length) * (.7 + (1 - e) + st);
    if (Math.random() < p) { const ws = own.map(o => { const k = o.use.k; let w = o.use.w || 1; w *= k === 'rest' ? .5 + st * 3 + (1 - e) : k === 'fun' ? .6 + (1 - e) * 2 : k === 'food' ? (tod >= HM(11, 30) && tod < HM(14, 30) ? 3 : .5) : k === 'focus' ? (e > .6 ? 1.6 : .4) : k === 'social' ? a.traits.soc * 1.5 + .3 : (o.use.who && o.use.who.includes(a.kpiKey) ? 2.4 : .5); return w; });
      let r = Math.random() * ws.reduce((s, x) => s + x, 0), o = own[0]; for (let i = 0; i < own.length; i++) { r -= ws[i]; if (r <= 0) { o = own[i]; break; } }
      const t = perkTask(a, o); if (t) { a.flags.perkT = SIM.min; return t; } } }
  return _fx(a); }; }
// ---- the Org panel
const grp = o => o.g === 'big' ? 2 : o.g === 'work' ? 1 : 0;
function officeHTML() {
  const e = officeEff(), n = owned().length, ou = SIM.ouse, zoneNow = SIM.agents.filter(a => live(a) && a.fire > SIM.min).length;
  const head = `<h3>🏢 Campus and office · ${n}/${OFFICE.length}</h3><div class="sm mut" style="margin-bottom:6px">Everything you buy gets built on the map and your team uses it. A break at an item calms stress, builds friendships and puts someone “in the zone” (+25% output for a while). Bigger investments give bigger, lasting lifts, and some upgrade earlier items.</div>` +
    (n ? `<div class="card" style="margin-bottom:6px"><div class="sm"><b>Return so far</b> on ${fmtK(owned().reduce((s, o) => s + o.cost, 0))} invested: ${ou.n} breaks taken (+${(ou.kpi || 0).toFixed(0)} KPI points, ${Math.round(ou.zone / 60)} hours of boosted output) · <b>${zoneNow}</b> in the zone now · engagement +${e.eng.toFixed(1)}/day · stress ${e.stress.toFixed(1)}/day · output +${Math.round(Math.min(.2, e.out) * 100)}%${Object.keys(e.kpi).length ? ' · ' + Object.entries(e.kpi).map(([k, v]) => `${KPI_DEF[k].label.split(' ')[0]} +${v.toFixed(1)}/day`).join(', ') : ''}${officeRun() ? ` · running cost ${fmtK(officeRun())}/mo` : ''}</div></div>` : '');
  const card = o => { const has = SIM.office[o.id], lock = o.req && !SIM.office[o.req], used = (ou.per[o.id] || {}).n || 0, u = o.use;
    const eff = effText(o), useT = u ? `Breaks: ${u.vb.replace(/^an? /, '')} · focus boost ${u.zone} min` : '';
    return `<div class="card" style="margin:0;${has ? 'border-color:#7be07a' : lock ? 'opacity:.55' : ''}"><div style="font-size:18px">${o.ic}${o.lv ? ` <span class="sm mut" style="font:700 10px var(--px)">LEVEL ${o.lv}</span>` : ''}</div><b class="sm">${o.n}</b><div class="sm mut" style="font-size:10.5px">${o.d}<br>${eff}${useT ? `<br><i>${useT}</i>` : ''}${has && used ? `<br>Used ${used}×` : ''}${o.req ? `<br>${lock ? '🔒 ' : '✓ '}Upgrades ${OFFICE.find(x => x.id === o.req).n}` : ''}</div><button class="btn sm" style="margin-top:4px;width:100%" data-office="${o.id}" ${has || lock ? 'disabled' : ''}>${has ? '✓ Installed' : lock ? 'Locked' : `Buy · ${fmtK(o.cost)}${o.run > 0 ? ' + ' + fmtK(o.run) + '/mo' : o.run < 0 ? ' · saves ' + fmtK(-o.run) + '/mo' : ''}`}</button></div>`; };
  const sec = (t, i) => { const l = OFFICE.filter(o => grp(o) === i).sort((a, b) => a.cost - b.cost); return `<h3 style="margin-top:10px">${t} <span class="mut sm">${l.filter(o => SIM.office[o.id]).length}/${l.length}</span></h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:6px">${l.map(card).join('')}</div>`; };
  return head + sec('🎉 Fun and wellbeing', 0) + sec('⚙️ Work and productivity', 1) + sec('🏗️ Big investments (£80k and up)', 2);
}
const _effT = effText; effText = function (o) { const t = _effT(o); return o.outBoost ? (t ? t + ' · ' : '') + `output +${Math.round(o.outBoost * 100)}% extra` : t; };
ACH.push(['bigspend', '💎', 'Big Spender', 'Install a £100k+ investment', g => (g.stats.bigOffice || 0) >= 1, 150], ['campus12', '🌳', 'Campus Life', 'Install 12 office items', g => (g.stats.office || 0) >= 12, 250], ['heli', '🚁', 'Helipad Boss', 'Build the helipad', () => !!SIM.office.heli, 300], ['tier3', '🍽️', 'Michelin Canteen', 'Open the executive restaurant', () => !!SIM.office.coffee3, 200], ['break50', '🎯', 'Well-Rested', 'Your team takes 50 breaks at office items', () => SIM.ouse.n >= 50, 150]);
