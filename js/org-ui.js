// ---------- Org & P&L tabs, plus hire/fire controls ----------
TABS.splice(2, 0, ['org', '🏢 Org']); TABS.splice(4, 0, ['fin', '💰 P&L']); TABS.splice(1, 0, ['inbox', '📥 Inbox']);
Object.assign(UI, { fireArm: null, orgMsg: '', hireRole: 'sales_exec', finLock: 0 });

const _renderTab = UI.renderTab;
UI.renderTab = function (force) { if (this.tab === 'inbox') return this.renderInbox(force); if (this.tab === 'org') return this.renderOrg(force); if (this.tab === 'fin') return this.renderFin(force); return _renderTab.call(this, force); };

UI.setHTML = function (key, html, force) {
  const b = $('#tabbody'); if (!force && b.dataset.k === key && this['_h_' + key] === html) return;
  const st = b.scrollTop; b.innerHTML = html; b.dataset.k = key; this['_h_' + key] = html; b.scrollTop = st; this._k = null;
};

// ----- Org tab: roster, hiring, alumni -----
UI.renderOrg = function (force) {
  const n = SIM.agents.length, cash = SIM.fin.cash, payroll = SIM.agents.reduce((s, a) => s + salaryOf(a), 0);
  const rank = ranking();
  const roster = rank.map(({ a, p }, i) => {
    if (!a.def.hired && typeof EXEC_IDS !== "undefined" && EXEC_IDS.includes(a.id)) return "";
    const armed = this.fireArm === a.id;
    const ramp = a.def.hired && rampOf(a) < 1 ? ` · ramping ${Math.round(rampOf(a) * 100)}%` : '';
    const act = a.leaving ? '<span class="sm mut">leaving…</span>' : armed ? `<button class="btn sm dgr" data-fireok="${a.id}">⚠ Confirm — severance ${fmtK(severanceFor(a))}</button> <button class="btn sm" data-firecancel="1">Keep</button>` : `<button class="btn sm" data-fire="${a.id}">🔥 Fire</button>`;
    return `<div class="card"><div class="person" data-sel="${a.id}" style="cursor:pointer;padding:0"><img src="${a.def.portrait}" style="width:36px;height:36px"><div style="flex:1;min-width:0"><div class="n"><a data-sel="${a.id}" style="cursor:pointer">${a.name}</a> ${roleTag(a)} <span class="mut sm">#${i + 1}</span></div><div class="a">${BUILDINGS[a.def.desk[0]].short} · ${fmtK(salaryOf(a))}/yr · ${a.def.hired ? 'hired ' + tenureDays(a) + 'd ago' : 'founding team'}${ramp}</div><div class="a">${KPI_DEF[a.kpiKey].icon} ${KPI_DEF[a.kpiKey].label} · score ${p.score.toFixed(0)} · ⚡${Math.round(a.engage)}</div></div></div><div class="row" style="margin-top:5px;flex-wrap:wrap">${a.leaving ? '' : payRow(a)}<span style="flex:1"></span>${act}</div></div>`;
  }).join('');
  const T = HIRE_ROLES[this.hireRole], cands = SIM.cands && SIM.cands.roleKey === this.hireRole ? SIM.cands.list : [];
  const full = n >= MAX_STAFF;
  const candHTML = cands.map(c => `<div class="card"><div class="person" style="cursor:default;padding:0"><img src="${c.portrait}" style="width:44px;height:44px"><div style="flex:1;min-width:0"><div class="n">${c.name} <span class="role">${esc(T.role)}</span></div><div class="a">Asking ${fmtK(c.sal)}/yr · agency fee ${fmtK(Math.round(c.sal * .15))}</div></div></div>${c.notes.map(x => `<div class="sm">${x}</div>`).join('')}<div class="row" style="margin-top:5px;justify-content:flex-end"><button class="btn sm on" data-hire="${c.cid}" ${full ? 'disabled' : ''}>✍️ Make offer</button></div></div>`).join('');
  const alumni = SIM.alumni.slice(0, 8).map(a => `<div class="row sm" style="margin:3px 0"><img src="${a.portrait}" style="width:22px;height:22px"><span>${a.name} · ${a.role}</span><span class="mut" style="margin-left:auto">day ${a.day} · ${a.reason}</span></div>`).join('');
  const html = `<div class="tiles"><div class="tile"><small>Headcount</small><b>${n} / ${MAX_STAFF}</b><small>${deskCapacity() - n} desks free</small></div><div class="tile"><small>Cash</small><b class="${cash < 1200 ? 'bad' : ''}">${fmtK(cash)}</b><small>leadership payroll ${fmtK(payroll)}/yr</small></div></div>
    ${this.orgMsg ? `<div class="card" style="border-color:#ff8a6a">${esc(this.orgMsg)}</div>` : ''}
    ${execHTML()}${watchHTML()}<h3>Staff · ranked by performance</h3>${roster.replace(/\s/g, "") ? roster : `<div class="sm mut">No hires yet. Hire below to back up your executives.</div>`}<h3>Hire</h3><div class="card"><div class="row"><select data-orole="1" style="flex:1">${Object.entries(HIRE_ROLES).map(([k, r]) => `<option value="${k}" ${k === this.hireRole ? "selected" : ""}>${(DEPT[k] || "")} · ${r.role} — ${KPI_DEF[r.kpi].label} · from ${fmtK(r.sal)}</option>`).join('')}</select></div>
      <div class="sm mut" style="margin:5px 0">${esc(T.focus)}. Reports into ${SIM.byId[T.lead] && !SIM.byId[T.lead].gone ? SIM.byId[T.lead].name + ' (' + SIM.byId[T.lead].role + ')' : 'nobody — the lead role is empty'} · ${BUILDINGS[T.b].short}.</div>
      <div class="row"><button class="btn on" data-find="1" ${full ? 'disabled' : ''}>🔎 ${cands.length ? 'Search again' : 'Find candidates'}</button><span class="sm mut">${full ? 'Team is full' : 'Interview three candidates'}</span></div></div>
    ${candHTML}<div class="sm mut">Interview notes are impressions, not facts: references can be wrong. New hires ramp up over about five days and lift their KPI more the higher their skill. You can tune their behaviour dials once they join.</div>
    ${staffHTML()}${enableHTML()}${alumni ? '<h3>Alumni</h3>' + alumni : ''}`;
  if (performance.now() - this.finLock < 1500) return; this.setHTML('org', html, force);
};

// ----- P&L tab -----
UI.renderFin = function (force) {
  const F = SIM.fin, A = F.acc, S = finSum(A), rt = F.rate, R = rt.R, day = Math.min(30, (SIM.min - F.mStart) / 1440);
  const cls = (v, hi = true) => Math.abs(v) < .5 ? '' : (v > 0) === hi ? 'good' : 'bad', pc = (a, f) => f ? ((a / f - 1) * 100).toFixed(1) + '%' : '–';
  const row = (label, fc, act, hi = true, t = false) => `<tr class="${t ? 't' : ''}"><td>${label}</td><td>${fmtK(fc)}</td><td>${fmtK(act)}</td><td class="${cls(act - fc, hi)}">${fmtKs(act - fc)}</td><td class="${cls(act - fc, hi)}">${fc ? pc(act, fc) : '–'}</td></tr>`;
  const lines = Object.entries(FIN.lines).map(([k, L]) => row(`<span class="dot" style="background:${L.col}"></span>${L.label}`, A.fc[k], A.rev[k])).join('');
  const opFc = A.leadFc + A.wider + A.mktFc + A.tech + A.ga + A.oth, opAct = A.lead + A.wider + A.mkt + A.tech + A.ga + A.oth + A.one;
  const table = `<table class="ft"><tr><th></th><th>Forecast</th><th>Actual</th><th>Var</th><th>%</th></tr>${lines}${row('Total revenue', S.fcRev, S.rev, true, true)}${row('Gross profit', S.fgp, S.gp, true, true)}${row('Operating costs', opFc, opAct, false)}${row('EBITDA', S.febitda, S.ebitda, true, true)}</table>`;
  const gm = S.rev ? S.gp / S.rev * 100 : 0, fgm = S.fcRev ? S.fgp / S.fcRev * 100 : 0, em = S.rev ? S.ebitda / S.rev * 100 : 0;
  const runway = rt.ebitda < 0 ? `${Math.max(0, F.cash / -rt.ebitda).toFixed(1)} months runway` : 'cash generative';
  const tiles = `<div class="tiles"><div class="tile"><small>Revenue today · ${Math.round(day * 24)}h in</small><b>${fmtK(S.rev)}</b><small class="${cls(S.rev - S.fcRev)}">${fmtKs(S.rev - S.fcRev)} (${pc(S.rev, S.fcRev)}) vs forecast</small></div>
    <div class="tile"><small>EBITDA today</small><b class="${cls(S.ebitda)}">${fmtK(S.ebitda)}</b><small>forecast ${fmtK(S.febitda)} · margin ${em.toFixed(1)}%</small></div>
    <div class="tile"><small>Gross margin</small><b>${gm.toFixed(1)}%</b><small class="${cls(gm - fgm)}">forecast ${fgm.toFixed(1)}%</small></div>
    <div class="tile"><small>Cash</small><b class="${F.cash < 500 ? 'bad' : ''}">${fmtK(F.cash)}</b><small>run-rate ${fmtKs(rt.ebitda)}/mo · ${runway}</small></div></div>`;
  // drivers
  const sf = R.hw.sf, up = { hw: `Leads vs forecast ${Math.round(SIM.kpi.brand)}% feed the sales pipeline`, rec: `Product ${Math.round(SIM.kpi.product)}% and culture ${Math.round(SIM.kpi.culture)}% feed retention`, pay: `Platform reliability · price pressure from ${TOP().name}`, ef: 'Product roadmap delivery and merchant onboarding' };
  const drivers = Object.entries(FIN.lines).map(([k, L]) => {
    const K = SIM.kpi[L.kpi] ?? 60, owners = SIM.agents.filter(a => a.kpiKey === L.kpi), v = A.rev[k] - A.fc[k];
    const own = owners.length ? owners.map(a => `<span class="role" style="background:rgba(255,255,255,.1);color:var(--tx)">${a.name} · ${SHORT[a.id]} · ${Math.round(perfOf(a).score)}</span>`).join(' ') : '<span class="bad">⚠ Nobody owns this driver — it will decay</span>';
    return `<div class="card"><div class="row"><b>${L.label}</b><span style="margin-left:auto" class="${cls(v)}">${fmtKs(v)} (${pc(A.rev[k], A.fc[k])})</span></div>
      <div class="dv"><span class="l">${KPI_DEF[L.kpi].icon} ${KPI_DEF[L.kpi].label.replace(' vs forecast', '')}</span><div class="bar"><i style="left:0;width:${clamp(K, 0, 100)}%;background:${L.col}"></i></div><span class="r">${Math.round(K)}%</span></div>
      <div class="sm mut">Run-rate ${fmtK(R[k].rev)}/mo vs ${fmtK(L.fc)} forecast · ↑ ${up[k]}</div><div style="margin-top:3px">${own}</div></div>`;
  }).join('');
  const mshare = `<div class="sm">Market share <b>${SIM.share.toFixed(1)}%</b> → revenue effect <b class="${cls(sf - 1)}">${((sf - 1) * 100).toFixed(1)}%</b> across all lines (${TOP().name} leads at ${SIM.rival.toFixed(1)}%).</div>`;
  // bridge
  const mx = Math.max(1, ...S.bridge.map(x => Math.abs(x.v)));
  const bridge = `<div class="sm mut" style="margin-bottom:4px">Forecast EBITDA ${fmtK(S.febitda)} → actual ${fmtK(S.ebitda)}</div>` + S.bridge.map(x => { const w = Math.abs(x.v) / mx * 50; return `<div class="dv"><span class="l">${x.label}</span><div class="bar"><i style="left:50%;width:1px;background:#fff;opacity:.35"></i><i style="${x.v >= 0 ? 'left:50%' : `left:${50 - w}%`};width:${w}%;background:${x.v >= 0 ? '#7be07a' : '#ff6a6a'}"></i></div><span class="r ${cls(x.v)}">${fmtKs(x.v)}</span></div>`; }).join('');
  // trend chart
  const D = F.daily; let chart = '<div class="sm mut">The trend chart appears after the first full day.</div>';
  if (D.length >= 2) {
    const W = 290, H = 90, mxv = Math.max(...D.map(d => Math.max(d.rev, d.fc))) * 1.05, mnv = Math.min(0, ...D.map(d => d.ebitda)), X = i => 4 + i / (D.length - 1) * (W - 8), Y = v => H - 6 - (v - mnv) / (mxv - mnv) * (H - 12);
    const pl = (f, c, dash) => `<polyline fill="none" stroke="${c}" stroke-width="2" ${dash ? 'stroke-dasharray="4 3"' : ''} points="${D.map((d, i) => X(i).toFixed(1) + ',' + Y(f(d)).toFixed(1)).join(' ')}"/>`;
    chart = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="background:rgba(255,255,255,.04);border-radius:8px">${mnv < 0 ? `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#fff" opacity=".2"/>` : ''}${pl(d => d.fc, '#9a96b0', true)}${pl(d => d.rev, '#7be0d0')}${pl(d => d.ebitda, '#ffa860')}</svg><div class="sm mut"><span style="color:#7be0d0">━</span> revenue run-rate <span style="color:#9a96b0">╍</span> forecast <span style="color:#ffa860">━</span> EBITDA run-rate (per month, by day)</div>`;
  }
  const hist = F.hist.slice(0, 4).map(h => `<tr><td>Day ${h.month}</td><td>${fmtK(h.rev)}</td><td class="${cls(h.rev - h.fcRev)}">${pc(h.rev, h.fcRev)}</td><td class="${cls(h.ebitda - h.febitda)}">${fmtK(h.ebitda)}</td></tr>`).join('');
  const ledger = F.ledger.slice(0, 8).map(l => `<div class="sm" style="margin:2px 0">• ${esc(l.label)} <b class="bad">−${fmtK(l.amt)}</b> <span class="mut">${fmtT(l.min)}</span></div>`).join('');
  const html = `<div class="sm mut" style="margin-bottom:6px">Day ${SIM.day()} · £ · these are daily figures; "per month" labels are run-rates. All figures are illustrative.</div>${tiles}
    ${cashHTML()}${window.initsHTML ? initsHTML() : ""}${bizHTML()}<h3>Today so far</h3>${table}
    ${spendHTML()}`;
  if (performance.now() - this.finLock < 1500) return; this.setHTML('fin', html, force);
};

// ----- events -----
const _bodyClick = UI.bodyClick;
UI.bodyClick = function (e) {
  const t = e.target.closest('[data-hire],[data-find],[data-fire],[data-fireok],[data-firecancel],[data-act],[data-dec],[data-fund]'); if (!t) return _bodyClick.call(this, e);
  if (t.dataset.dec) { decide(t.dataset.dec, +t.dataset.opt); this.renderInbox(true); return; }
  if (t.dataset.fund) { const d = addDecision('funding', {}); if (!d) this.orgMsg = 'Too many open decisions'; this.renderInbox(true); return; }
  if (t.dataset.act) { const a = SIM.byId[t.dataset.id]; const r = t.dataset.act === 'raise' ? giveRaise(a, 8) : t.dataset.act === 'bonus' ? giveBonus(a, 5) : promote(a); this.orgMsg = r.ok ? '' : r.msg; this.renderOrg(true); return; }
  this.orgMsg = '';
  if (t.dataset.find) searchCandidates(this.hireRole);
  else if (t.dataset.hire) { const c = SIM.cands && SIM.cands.list.find(x => x.cid == t.dataset.hire); if (c) { const r = hireCandidate(c); if (!r.ok) this.orgMsg = r.msg; else { this.sc.focus(r.a.id, false); } } }
  else if (t.dataset.fire) this.fireArm = t.dataset.fire;
  else if (t.dataset.firecancel) this.fireArm = null;
  else if (t.dataset.fireok) { const r = fireAgent(SIM.byId[t.dataset.fireok]); this.fireArm = null; if (!r.ok && r.msg) this.orgMsg = r.msg; }
  this.renderOrg(true);
};
const _bodyChange = UI.bodyChange;
UI.bodyChange = function (e) { const t = e.target; if (t.dataset.orole) { this.hireRole = t.value; return this.renderOrg(true); } return _bodyChange.call(this, e); };
const _bodyInput = UI.bodyInput;
UI.bodyInput = function (e) { const t = e.target; if (t.dataset.mkt) { SIM.fin.mkt = +t.value / 100; this.finLock = performance.now(); const sp = t.nextElementSibling; if (sp) sp.textContent = `${t.value}% · ${fmtK(FIN.mkt * SIM.fin.mkt)}/mo`; return; } return _bodyInput.call(this, e); };

// ----- inspector: job & pay card, fire -----
UI.orgCardHTML = function (a) {
  if (a.leaving) return '<h3>Employment</h3><div class="card sm">This person is leaving the company.</div>';
  const armed = this.fireArm === a.id, rk = ranking().findIndex(r => r.a === a) + 1;
  return `<h3>Employment</h3><div class="card"><div class="sm">${esc(a.def.full || a.role)} · ${BUILDINGS[a.def.desk[0]].short} · ${fmtK(salaryOf(a))}/yr · ${a.def.hired ? `hired ${tenureDays(a)} days ago · skill ${(skillOf(a) * 100).toFixed(0)}% · ramp-up ${Math.round(rampOf(a) * 100)}%` : 'founding team'}</div>
    <div class="sm mut">Rank #${rk} of ${SIM.agents.length}. Firing costs ${fmtK(severanceFor(a))} severance and unsettles the team${rk <= 3 ? ' — especially a top performer' : ''}.</div>
    <div class="row" style="margin-top:6px">${armed ? `<button class="btn sm dgr" data-fireok="${a.id}">⚠ Confirm fire</button><button class="btn sm" data-firecancel="1">Keep</button>` : `<button class="btn sm" data-fire="${a.id}">🔥 Fire ${esc(a.name)}</button>`}</div></div>`;
};
const _renderRight = UI.renderRight;
UI.renderRight = function (force) {
  _renderRight.call(this, force); const id = SIM.selected; if (!id) return; const a = SIM.byId[id]; if (!a || a.gone) return;
  const el = $('#right'); let c = el.querySelector('#orgCard'); if (!c) { c = document.createElement('div'); c.id = 'orgCard'; el.appendChild(c); } const h = this.orgCardHTML(a); if (c.dataset.h !== h) { c.innerHTML = h; c.dataset.h = h; }
};
const _rightClick = UI.rightClick;
UI.rightClick = function (e) {
  const t = e.target.closest('[data-fire],[data-fireok],[data-firecancel]'); if (!t) return _rightClick.call(this, e);
  if (t.dataset.fire) this.fireArm = t.dataset.fire; else if (t.dataset.firecancel) this.fireArm = null;
  else if (t.dataset.fireok) { const r = fireAgent(SIM.byId[t.dataset.fireok]); this.fireArm = null; if (r.msg) this.orgMsg = r.msg; }
  this.renderRight(true);
};

// ----- layout: collapsible floating minimap -----
$('#mmT').onclick = () => { const m = $('#mm'); m.classList.toggle('min'); $('#mmT').textContent = m.classList.contains('min') ? '▸' : '▾'; };

// ----- pay row (roster), inbox, board card, save controls -----
function payRow(a) {
  const risk = flightRisk(a), rc = risk > .55 ? 'bad' : risk > .3 ? '' : 'good', rf = a.raiseMin != null && SIM.min - a.raiseMin < 14 * 1440;
  return `<span class="sm ${rc}" title="Flight risk: chance they leave">${risk > .55 ? '⚠' : '🛟'} risk ${Math.round(risk * 100)}%</span><button class="btn sm" data-act="raise" data-id="${a.id}" title="+8% salary" ${rf ? 'disabled' : ''}>💷 +8%</button><button class="btn sm" data-act="bonus" data-id="${a.id}" title="£5k bonus">🎁</button>${a.def.hired ? `<button class="btn sm" data-act="promote" data-id="${a.id}" title="Promote (+15% pay)">⬆</button>` : ''}`;
}
UI.renderInbox = function (force) {
  const G = SIM.gov, open = openDecisions(), done = SIM.decisions.filter(d => d.status !== 'open').slice(0, 8);
  const card = d => { const k = DK[d.kind], from = k.from ? SIM.byId[k.from(d.data)] : null, left = Math.max(0, Math.round((d.expires - SIM.min) / 60));
    return `<div class="card" style="border-color:rgba(255,207,106,.45)"><div class="row"><b>${k.icon} ${esc(k.title(d.data))}</b></div><div class="sm mut">${esc(k.body(d.data))}${from ? ` · raised by ${from.name} (${from.role})` : ''} · <b>${left >= 24 ? Math.floor(left / 24) + 'd ' : ''}${left % 24}h</b> left</div><div style="height:3px;border-radius:2px;background:rgba(255,255,255,.12);margin:4px 0"><div style="height:100%;width:${clamp((d.expires - SIM.min) / Math.max(1, d.expires - d.min) * 100, 0, 100)}%;background:#ffd24a;border-radius:2px"></div></div>
      <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px">${k.opts(d.data).map((o, i) => `<button class="btn" style="text-align:left" data-dec="${d.id}" data-opt="${i}">${esc(o.label)}${o.hint ? `<br><small class="mut">${esc(o.hint)}</small>` : ''}</button>`).join('')}</div></div>`; };
  const hist = done.map(d => { const k = DK[d.kind]; return `<div class="sm" style="margin:3px 0">${d.status === 'done' ? '✅' : '⌛'} ${esc(k.title(d.data))}<br><span class="mut">→ ${esc(d.choice || '')}${d.result ? ' · ' + esc(d.result) : ''}</span></div>`; }).join('');
  const html = `<div class="sm mut" style="margin-bottom:8px">Your team brings you the calls only the CEO can make. Undecided items expire after a day, and indecision has a cost.</div>${this.orgMsg ? `<div class="card" style="border-color:#ff8a6a">${esc(this.orgMsg)}</div>` : ''}
    ${open.length ? open.map(card).join('') : '<div class="card mut">Nothing needs your decision right now. 🎉</div>'}
    <div class="row"><button class="btn sm" data-fund="1">🏦 Open funding talks</button></div>
    ${window.initsHTML ? initsHTML() : ''}${hist ? '<h3>Recent decisions</h3>' + hist : ''}`;
  if (performance.now() - this.finLock < 1500) return; this.setHTML('inbox', html, force);
};
UI.boardHTML = function () {
  const G = SIM.gov, c = G.conf, col = c > 65 ? '#7be07a' : c > 40 ? '#ffd24a' : '#ff6a6a', fr = G.freeze > SIM.min;
  return `<div class="card"><div class="row"><b>🏛️ The board</b><span class="sm mut" style="margin-left:auto">your stake ${G.own}%${G.raised ? ` · ${G.raised} round${G.raised > 1 ? 's' : ''}` : ''}</span></div>
    <div class="dv"><span class="l">Confidence</span><div class="bar"><i style="left:0;width:${c}%;background:${col}"></i></div><span class="r">${Math.round(c)}%</span></div>
    <div class="sm ${fr ? 'bad' : 'mut'}">${fr ? `🧊 Hiring frozen for ${Math.ceil((G.freeze - SIM.min) / 1440)} more days` : c < 40 ? 'The board is losing patience.' : c > 78 ? 'The board is delighted.' : 'The board is watching the monthly close.'}${G.freeFees ? ` · ${G.freeFees} fee-free hire${G.freeFees > 1 ? 's' : ''} banked` : ''}</div>
    ${G.history.length ? `<div class="sm mut">Last reviews: ${G.history.slice(0, 4).map(h => `M${h.month} ${h.conf}% (${h.d >= 0 ? '+' : ''}${h.d})`).join(' · ')}</div>` : '<div class="sm mut">First board review at the end of month 1.</div>'}</div>`;
};
// board card on the P&L tab (insert after tiles) and employment detail in the inspector
{
  const _rf = UI.renderFin; UI.renderFin = function (force) { const _sh = this.setHTML; this.setHTML = function (k, html, f) { _sh.call(this, k, html.replace('<h3>Raw performance', this.boardHTML() + '<h3>Raw performance'), f); }; try { _rf.call(this, force); } finally { this.setHTML = _sh; } };
  const _oc = UI.orgCardHTML; UI.orgCardHTML = function (a) { let h = _oc.call(this, a); if (a.leaving) return h; const r = flightRisk(a); return h.replace('<div class="sm mut">Rank', `<div class="sm">💷 ${Math.round(salaryOf(a) / mktOf(a) * 100)}% of market rate · flight risk <b class="${r > .55 ? 'bad' : r > .3 ? '' : 'good'}">${Math.round(r * 100)}%</b>${a.def.hired ? ` · level ${a.level || 0}` : ''}</div><div class="sm mut">Rank`); };
}
setInterval(() => { const b = document.querySelector('#tabs [data-t=inbox]'); if (b && SIM.decisions) b.dataset.n = openDecisions().length; }, 700);
$('#svNow').onclick = () => { $('#svInfo').textContent = autosave() ? `Saved at Day ${SIM.day()} ${fmtT(SIM.min)}.` : 'Could not save (browser storage is blocked).'; };
$('#svNew').onclick = () => { if (!$('#svNew').dataset.sure) { $('#svNew').dataset.sure = 1; $('#svNew').textContent = '⚠ Click again to restart from day 1'; return; } window.noSave = true; localStorage.removeItem(SAVE_KEY); location.reload(); };

// ----- live diary tab -----
Object.assign(UI, { diaryKind: 'all' });
UI.renderDiary = function (force) {
  const b = $('#tabbody'), first = SIM.diaries[0], key = 'diary|' + this.diaryAgent + '|' + this.diaryKind + '|' + SIM.diaries.length + '|' + (first ? first.min : 0) + '|' + SIM.diaries.filter(d => d.llm).length;
  if (!force && b.dataset.k === key) return; const st = b.scrollTop, nearTop = st < 40;
  const ds = SIM.diaries.filter(d => (this.diaryAgent === 'all' || d.id === this.diaryAgent) && (this.diaryKind === 'all' || (this.diaryKind === 'live' ? d.kind === 'live' : d.kind !== 'live'))).slice(0, 120);
  let lastDay = 0;
  const html = `<div class="row"><select data-da="1" style="flex:1">${this.agentOpts(this.diaryAgent, true)}</select><select data-dk="1" style="width:92px"><option value="all" ${this.diaryKind === 'all' ? 'selected' : ''}>All</option><option value="live" ${this.diaryKind === 'live' ? 'selected' : ''}>Live log</option><option value="day" ${this.diaryKind === 'day' ? 'selected' : ''}>Daily</option></select></div>
    <div class="sm mut" style="margin:6px 0">Live: each exec logs what they’re doing every ~2 hours and when something notable happens, so you can follow along. A fuller reflection is written when they go home.</div>` +
    (ds.length ? ds.map(d => { const a = SIM.byId[d.id]; if (!a) return ''; const hd = d.day !== lastDay ? `<h3>Day ${d.day}</h3>` : ''; lastDay = d.day;
      if (d.kind === 'live') return `${hd}<div class="ev" data-sel="${a.id}" style="cursor:pointer;border-left:3px solid ${a.def.color};border-radius:4px"><div class="i">${d.icon}</div><div class="x"><b>${a.name}</b> ${roleTag(a)} <span class="mut sm">${fmtT(d.min)}</span><div class="sm" style="${d.imp >= 4 ? 'font-weight:600' : ''}">${esc(d.text)}</div></div></div>`;
      return `${hd}<div class="card"><div class="person" style="cursor:default"><img src="${a.def.portrait}" style="width:30px;height:30px"><div><b>${a.name}</b> ${roleTag(a)} <span class="mut sm">${fmtT(d.min)} · end-of-day${d.llm ? ' · ✨ written by Claude' : ''}</span></div></div><div style="margin-top:6px;font-style:italic">“${esc(d.text)}”</div></div>`; }).join('') : '<p class="mut">Nothing logged yet — entries appear as the day unfolds.</p>');
  b.innerHTML = html; b.dataset.k = key; b.scrollTop = nearTop ? 0 : st; this._k = null;
};
const _bc2 = UI.bodyChange; UI.bodyChange = function (e) { if (e.target.dataset.dk) { this.diaryKind = e.target.value; return this.renderDiary(true); } return _bc2.call(this, e); };

// ----- live speech subtitles -----
{ const el = document.createElement('div'); el.id = 'subs'; document.body.appendChild(el);
  // one short line at a time, with quiet in between. Clicking a person shows everything they say; the Feed tab keeps the rest
  const SHOW = 7000, GAP = 20000; let cur = null, shownAt = -GAP;
  setInterval(() => { const now = performance.now(), sel = SIM.selected, pick = sel && (sel.id || sel); el.style.right = (sel ? 352 : 58) + 'px';
    if (cur && (now - shownAt > SHOW || !SIM.byId[cur.id])) cur = null;
    if (!cur && (pick || now - shownAt > GAP)) { const s = (SIM.speech || []).find(x => now - x.t < 4000 && SIM.byId[x.id] && (!pick || x.id === pick)); if (s && s.t !== el._t) { cur = s; el._t = s.t; shownAt = now; } }
    let h = ''; if (cur) { const a = SIM.byId[cur.id], x = cur.text.length > 80 ? cur.text.slice(0, 78).replace(/\s+\S*$/, '') + '…' : cur.text; h = `<div class="sb"><b style="color:${a.def.color}">${esc(a.name)}</b> ${esc(x)}</div>`; }
    if (el._h !== h) { el.innerHTML = h; el._h = h; } el.style.display = h && !SIM.replay && !document.body.classList.contains('coach-open') ? 'block' : 'none'; }, 300); }
