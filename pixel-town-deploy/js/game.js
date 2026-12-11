// ===== Gamification: CEO levels, daily quests, achievements, advisor, rival hyper-growth =====
const LEVELS = ['Founder', 'Operator', 'Scaler', 'Market Mover', 'Category Leader', 'Industry Titan', 'Legend'];
const xpFor = l => 80 * l * (l + 1) / 2;           // total XP to reach level l+1
const newGm = () => ({ xp: 0, lvl: 0, stats: { evs: 0, plays: 0, office: 0, ideas: 0, ideaWins: 0, enable: 0, dec: 0, raise: 0, bonus: 0, promo: 0, hire: 0, fire: 0, sprint: 0, dir: 0, counter: 0 }, ach: {}, quests: [], qDay: 0, streak: 0, bestStreak: 0, rank: null, log: [] });
const ACH = [
  ['first_call', '📥', 'First Call', 'Make your first decision', g => g.stats.dec >= 1, 40],
  ['decider', '⚖️', 'Decisive', 'Make 15 decisions', g => g.stats.dec >= 15, 100],
  ['recruiter', '🧑‍💼', 'Talent Magnet', 'Hire your first person', g => g.stats.hire >= 1, 60],
  ['full_house', '🏢', 'Full House', 'Reach 12 people', () => SIM.agents.length >= 12, 120],
  ['hard_choice', '🪓', 'Hard Choices', 'Let someone go', g => g.stats.fire >= 1, 50],
  ['generous', '🎁', 'Generous Boss', 'Give 3 raises or bonuses', g => g.stats.raise + g.stats.bonus >= 3, 70],
  ['kingmaker', '⬆️', 'Kingmaker', 'Promote 2 people', g => g.stats.promo >= 2, 80],
  ['sprinter', '🏁', 'Sprint Master', 'Run 5 sprints', g => g.stats.sprint >= 5, 90],
  ['delegator', '📣', 'Voice of God', 'Give 5 directives', g => g.stats.dir >= 5, 90],
  ['defender', '🛡️', 'Counter-Puncher', 'Win 5 counter-moves vs rivals', g => g.stats.counter >= 5, 110],
  ['sh22', '📈', 'Gaining Ground', 'Reach 22% market share', () => SIM.share >= 22, 80],
  ['sh25', '🥈', 'Quarter of the Market', 'Reach 25% market share', () => SIM.share >= 25, 120],
  ['rank1', '🥇', 'Top of the Table', 'Reach #1', () => SIM.rank === 1 && SIM.day() >= 5, 200],
  ['hold10', '🔥', 'Holding Steady', 'Hold #1 for 10 days', () => (SIM.flags.hold || 0) >= 10, 220],
  ['cash_rich', '💰', 'War Chest', 'Cash above £6m', () => SIM.fin && SIM.fin.cash > 6000, 100],
  ['happy', '💖', 'Great Place to Work', 'Culture above 95', () => SIM.kpi.culture > 95, 90],
  ['boardfave', '🎩', 'Board Favourite', 'Board confidence 80+', () => SIM.gov && SIM.gov.conf >= 80, 140],
  ['survivor', '🧗', 'Survivor', 'Reach day 60', () => SIM.day() >= 60, 100],
  ['champion', '🏆', 'World Champion', 'Complete the mission', () => SIM.flags.won, 600]
];
const gm = () => SIM.gm || (SIM.gm = newGm());
function toast(icon, title, sub, cls) {
  let box = document.getElementById('ach'); if (!box) { box = document.createElement('div'); box.id = 'ach'; document.body.appendChild(box); }
  const d = document.createElement('div'); d.className = 'at ' + (cls || ''); d.innerHTML = `<i>${icon}</i><div><b>${title}</b><div class="sm">${sub || ''}</div></div>`;
  box.prepend(d); while (box.children.length > 4) box.lastChild.remove(); setTimeout(() => d.classList.add('out'), 5200); setTimeout(() => d.remove(), 5700);
}
function addXP(n, why) {
  const g = gm(); g.xp += n; g.log.unshift({ min: SIM.min, n, why }); if (g.log.length > 14) g.log.pop();
  while (g.lvl < LEVELS.length * 3 && g.xp >= xpFor(g.lvl + 1)) { g.lvl++; if (SIM.gov) SIM.gov.conf = Math.min(100, SIM.gov.conf + 4); toast('⭐', `Level ${g.lvl + 1}: ${lvlName(g.lvl)}`, 'The board is impressed (+4 confidence)', 'big'); emit('god', '⭐', `CEO levelled up to ${lvlName(g.lvl)} (level ${g.lvl + 1})`, [], null, { big: true }); }
}
const lvlName = l => LEVELS[Math.min(LEVELS.length - 1, Math.floor(l / 3))] + (l % 3 ? ' ' + 'I'.repeat(l % 3 + 1) : '');
const bump = (k, n) => { gm().stats[k] += n || 1; };
// ---- hooks on player actions
{ const _d = decide; decide = function (id, i) { const r = _d(id, i); bump('dec'); addXP(15, 'decision'); return r; };
  const _r = giveRaise; giveRaise = function (a, p, f) { const r = _r(a, p, f); if (r && r.ok) { bump('raise'); addXP(10, 'raise'); } return r; };
  const _b = giveBonus; giveBonus = function (a, m) { const r = _b(a, m); if (r && r.ok) { bump('bonus'); addXP(10, 'bonus'); } return r; };
  const _p = promote; promote = function (a) { const r = _p(a); if (r && r.ok) { bump('promo'); addXP(25, 'promotion'); } return r; };
  const _h = hireCandidate; hireCandidate = function (c) { const n = SIM.agents.length, r = _h(c); if (SIM.agents.length > n) { bump('hire'); addXP(30, 'hire'); } return r; };
  const _f = fireAgent; fireAgent = function (a, o) { const r = _f(a, o); if (!(o && o.resign)) { bump('fire'); addXP(5, 'tough call'); } return r; };
  const _s = startSprint; startSprint = function (m) { const had = SIM.sprint; const r = _s(m); if (!had && SIM.sprint) { bump('sprint'); addXP(20, 'sprint'); } return r; };
  const _g = assignGod; assignGod = function () { const r = _g.apply(this, arguments); bump('dir'); addXP(15, 'directive'); return r; };
  const _e = emit; emit = function (type, icon) { const r = _e.apply(this, arguments); if (icon === '🛡️') { bump('counter'); addXP(25, 'counter-move'); } return r; };
}
// ---- daily quests
const QPOOL = [
  { id: 'dec', t: 'Make 2 decisions in the Inbox', key: 'dec', goal: 2, xp: 40 },
  { id: 'sprint', t: 'Launch a sprint', key: 'sprint', goal: 1, xp: 35 },
  { id: 'dir', t: 'Give an exec a directive (👑 CEO tab)', key: 'dir', goal: 1, xp: 35 },
  { id: 'rew', t: 'Reward someone (raise or bonus)', key: ['raise', 'bonus'], goal: 1, xp: 35 },
  { id: 'counter', t: 'Win a counter-move against a rival', key: 'counter', goal: 1, xp: 50 },
  { id: 'kpi', t: () => `Lift the average KPI to ${Math.min(95, Math.ceil(SIM.avg) + 3)}%`, thr: () => Math.min(95, Math.ceil(SIM.avg) + 3), val: () => SIM.avg, xp: 45 },
  { id: 'share', t: () => `Reach ${(SIM.share + .15).toFixed(1)}% market share`, thr: () => SIM.share + .15, val: () => SIM.share, xp: 55 },
  { id: 'cult', t: 'Keep culture above 85%', thr: () => 85, val: () => SIM.kpi.culture, xp: 30 }
];
function newQuests() {
  const g = gm(), pool = QPOOL.slice(), qs = [];
  while (qs.length < 3 && pool.length) { const q = pool.splice((Math.random() * pool.length) | 0, 1)[0]; const o = { id: q.id, t: typeof q.t === 'function' ? q.t() : q.t, xp: q.xp, done: false };
    if (q.key) { const ks = [].concat(q.key); o.keys = ks; o.goal = q.goal; o.base = ks.reduce((s, k) => s + g.stats[k], 0); } else { o.thr = q.thr(); o.valf = q.id; } qs.push(o); }
  g.quests = qs; g.qDay = SIM.day();
}
let qVal = o => o.keys ? o.keys.reduce((s, k) => s + gm().stats[k], 0) - o.base : o.valf === 'kpi' ? SIM.avg : o.valf === 'share' ? SIM.share : SIM.kpi.culture;
const qGoal = o => o.keys ? o.goal : o.thr;
function questTick() {
  const g = gm(); if (g.qDay !== SIM.day()) {
    if (g.quests.length) { const all = g.quests.every(q => q.done); if (all) { g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak); const b = 20 * Math.min(g.streak, 5); addXP(b, 'quest streak'); toast('🔥', `Streak ×${g.streak}!`, `All daily quests done — +${b} XP`, 'big'); } else g.streak = 0; }
    newQuests(); toast('📋', 'New daily quests', 'Open 🎮 Goals to see them');
  }
  g.quests.forEach(q => { if (!q.done && qVal(q) >= qGoal(q)) { q.done = true; addXP(q.xp, 'quest'); toast('✅', 'Quest complete', `${q.t} · +${q.xp} XP`); } });
  ACH.forEach(([id, ic, nm, ds, fn, xp]) => { if (!g.ach[id] && fn(g)) { g.ach[id] = SIM.min; addXP(xp, 'achievement'); toast(ic, `Achievement: ${nm}`, `${ds} · +${xp} XP`, 'big'); } });
  if (g.rank != null && SIM.rank !== g.rank) { const up = SIM.rank < g.rank; toast(up ? '📈' : '📉', up ? `Up to #${SIM.rank}!` : `Slipped to #${SIM.rank}`, up ? 'You overtook a rival' : `${TOP().name} is pulling ahead — respond!`, up ? '' : 'bad'); if (up) addXP(60, 'overtook rival'); }
  g.rank = SIM.rank;
}
// ---- advisor: what should I do now?
function advice() {
  const out = [], add = (i, t, tab) => out.push({ i, t, tab });
  const n = openDecisions().length; if (n) add('📥', `${n} decision${n > 1 ? 's' : ''} waiting — undecided items expire`, 'inbox');
  const ks = Object.keys(KPI_DEF).sort((a, b) => SIM.kpi[a] - SIM.kpi[b]); const w = ks[0];
  if (SIM.kpi[w] < 40) { const o = SIM.agents.find(a => a.kpiKey === w); add('🎯', `${KPI_DEF[w].label} is only ${Math.round(SIM.kpi[w])}% — ${o ? o.name + ' owns it: give them a directive or a bonus' : 'nobody owns it: hire for it'}`, o ? 'god' : 'org'); }
  if (SIM.fin && SIM.fin.cash < 2000) add('💸', `Cash is down to ${fmtK(SIM.fin.cash)} — cut costs or raise funds`, 'fin');
  if (SIM.gov && SIM.gov.conf < 40) add('🎩', `Board confidence is ${Math.round(SIM.gov.conf)}% — hit forecast to avoid a hiring freeze`, 'fin');
  const risky = SIM.agents.filter(a => a.def.hired || true).map(a => [a, flightRisk(a)]).sort((x, y) => y[1] - x[1])[0]; if (risky && risky[1] > .55) add('🚪', `${risky[0].name} is a flight risk (${Math.round(risky[1] * 100)}%) — pay or promote them`, 'org');
  if (SIM.rank > 1) add('🏁', `You're #${SIM.rank}. Gap to ${TOP().name}: ${(SIM.rival - SIM.share).toFixed(1)} pts — run a sprint and answer rival moves`, 'perf'); else add('🔥', `You're #1 — hold it ${Math.max(0, 30 - Math.floor(SIM.flags.hold || 0))} more days`, 'perf');
  if (!SIM.sprint && out.length < 4) add('⚡', 'No sprint running — a 3-hour race lifts everyone’s output', 'goals');
  return out.slice(0, 4);
}
// ---- rival hyper-growth
const _od3 = orgDaily; orgDaily = function () { _od3(); SIM.comps.forEach(c => { if (c.id === 'flux') c.share += Math.max(0, .05 - c.share / 700); if (c.id === 'pocket') c.share += .015; if (c.id === 'orbit' && SIM.day() % 15 === 0) c.share += .1; }); };
const _om3 = orgMinute; orgMinute = function () { _om3(); if (Math.floor(SIM.min / 5) !== SIM._qt) { SIM._qt = Math.floor(SIM.min / 5); try { questTick(); } catch (e) { console.warn(e); } } };
const _is3 = initSim; initSim = function () { _is3(); SIM.gm = newGm(); };
// save/load
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.gm = SIM.gm; S.comps = SIM.comps.map(c => ({ id: c.id, share: c.share, mom: c.mom })); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; };
  const _ap = applySave; applySave = function (S) { _ap(S); if (S.gm) { SIM.gm = Object.assign(newGm(), S.gm); SIM.gm.stats = Object.assign(newGm().stats, S.gm.stats); SIM.gm.rank = null; } }; }
// ---- UI
TABS.splice(1, 0, ['goals', '🎮 Goals']);
UI.renderGoals = function (force) {
  const g = gm(), l = g.lvl, lo = l ? xpFor(l) : 0, hi = xpFor(l + 1), pct = Math.round((g.xp - lo) / (hi - lo) * 100), adv = advice();
  const html = `<div class="card"><div class="row"><div style="font:700 26px var(--px)">⭐ ${l + 1}</div><div style="flex:1"><b>${lvlName(l)}</b><div class="bar"><i style="width:${pct}%"></i></div><div class="sm mut">${g.xp - lo} / ${hi - lo} XP to next level · streak 🔥${g.streak} (best ${g.bestStreak})</div></div></div></div>
  ${bizHTML()}<h3>💡 What should I do now?</h3>${adv.map(a => `<div class="adv" data-goto="${a.tab}"><i>${a.i}</i><span>${esc(a.t)}</span><em>›</em></div>`).join('') || '<p class="mut">All quiet. Nice work.</p>'}
  <div class="row" style="margin-top:6px"><button class="btn" data-gsprint="1" ${SIM.sprint ? 'disabled' : ''}>⚡ Start sprint</button><button class="btn" data-goto="inbox">📥 Inbox (${openDecisions().length})</button></div>
  <h3>📋 Today’s quests</h3>${g.quests.map(q => { const v = Math.min(qVal(q), qGoal(q)), p = Math.round(v / qGoal(q) * 100); return `<div class="card ${q.done ? 'dn' : ''}"><div class="row"><span style="flex:1">${q.done ? '✅' : '⬜'} ${esc(q.t)}</span><span class="mut sm">+${q.xp} XP</span></div><div class="bar"><i style="width:${p}%"></i></div></div>`; }).join('')}
  <h3>🏅 Achievements ${Object.keys(g.ach).length}/${ACH.length}</h3><div class="ach-grid">${ACH.map(([id, ic, nm, ds, , xp]) => `<div class="ag ${g.ach[id] ? 'on' : ''}" title="${esc(nm + ': ' + ds)} (+${xp} XP)"><i>${g.ach[id] ? ic : '🔒'}</i><b>${nm}</b><span class="sm mut">${ds}</span></div>`).join('')}</div>
  <h3>📜 Recent XP</h3>${g.log.map(x => `<div class="sm mut">+${x.n} XP · ${x.why} <span>${fmtT(x.min)}</span></div>`).join('') || '<p class="mut sm">Take actions to earn XP.</p>'}`;
  const b = $('#tabbody'); if (!force && b.dataset.k === html) return; const st = b.scrollTop; b.innerHTML = html; b.dataset.k = html; b.scrollTop = st; this._k = null;
};
{ const _rt = UI.renderTab; UI.renderTab = function (f) { if (this.tab === 'goals') return this.renderGoals(f); return _rt.call(this, f); };
  const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-goto],[data-gsprint]'); if (t) { if (t.dataset.gsprint) { startSprint(); this.renderGoals(true); return; } if (t.dataset.goto === 'goals') return; document.querySelector(`#tabs [data-t=${t.dataset.goto}]`).click(); return; } return _bc.call(this, e); }; }
{ const el = document.createElement('div'); el.id = 'xp'; el.title = 'CEO level — open 🎮 Goals'; el.onclick = () => document.querySelector('#tabs [data-t=goals]').click(); document.getElementById('mission').after(el);
  setInterval(() => { if (!SIM.gm) return; const g = SIM.gm, l = g.lvl, lo = l ? xpFor(l) : 0, p = (g.xp - lo) / (xpFor(l + 1) - lo) * 100, open = SIM.decisions ? openDecisions().length : 0; const h = `<b>⭐${l + 1}</b> <span>${lvlName(l)}</span><div class="mb2"><i style="width:${p}%"></i></div>${g.streak ? `<span>🔥${g.streak}</span>` : ''}${open ? `<span class="pill">📥${open}</span>` : ''}`; if (el._h !== h) { el.innerHTML = h; el._h = h; } }, 500); }
