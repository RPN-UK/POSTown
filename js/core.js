// ===== POStown core loop: cash -> customers -> ARPU =====
// Start small. Win customers (sales + marketing), build more to sell (product + platform, costs cash and time),
// earn more from each customer (ARPU, grown by CPO/CTO innovation), keep them (churn), and reinvest the cash.
const CORE = { PUSH: 39, REF: .0007, SAT: 46, IDEA: .0012, PAYMAX: .8, AXMAX: 1.35 };
const mktEff = x => { const v = Math.pow(x, .4), k = Math.pow(1.2, .4); return x <= 1.2 ? v : k + (v - k) * .3; };
const PROD_LV = [['Retail & hospitality templates', 150, 6], ['Loyalty & gift cards', 300, 9], ['Multi-site & kitchen display', 550, 13], ['Open API & app marketplace', 900, 18], ['AI back-office assistant', 1400, 24]];
const PLAT_LV = [['Reliability sprint', 120, 6, 'fewer outages'], ['Payments v2', 260, 9, 'payments attach grows faster'], ['Business-account rails', 480, 13, 'banking can launch'], ['Scale-out infrastructure', 800, 18, 'running costs per merchant fall 6%'], ['Fraud & risk engine', 1250, 24, 'fewer chargebacks, steadier payments']];
const ROUNDS = [[10000, 500, 'Seed extension'], [15000, 1000, 'Series A'], [25000, 1800, 'Series B'], [40000, 3000, 'Series C']];
const prodLv = () => (SIM.biz && SIM.biz.pl) || 0, platLv = () => (SIM.biz && SIM.biz.tl) || 0;

// One-off share bumps (events, levers, deals) were tuned for a 19% company. Scale them to our size; the engine and loads bypass this.
{ let sh = SIM.share, raw = false;
  Object.defineProperty(SIM, 'share', { get: () => sh, set: v => { if (raw) { sh = v; return; } const dl = v - sh; sh = sh + dl * clamp(sh / 19, .2, 1); }, enumerable: true, configurable: true });
  window.shareRaw = f => { raw = true; try { f(); } finally { raw = false; } }; }
// ---- people: morale drives output (steeper than before) and speed
function moraleF(a) { const e = clamp(a.engage, 5, 100) / 100, s = clamp(1 - ((a.mood && a.mood.stress) || 0) / 220, .7, 1); return clamp(.25 + 1.5 * Math.pow(e, 1.3), .3, 1.75) * s; }
function teamMorale() { const L = SIM.agents.filter(a => !a.gone); if (!L.length) return { e: 60, f: 1 }; return { e: L.reduce((s, a) => s + a.engage, 0) / L.length, f: L.reduce((s, a) => s + moraleF(a), 0) / L.length }; }

// ---- economics that scale with customers (so a small company has a small cost base)
{ const cut = () => 1 - .06 * Math.max(0, platLv() - 3);
  Object.defineProperties(FIN, { wider: { get: () => (20 + .012 * merchants() * cut()) * cfoCost(), enumerable: true, configurable: true }, ga: { get: () => (30 + .002 * merchants()) * cfoCost(), enumerable: true, configurable: true },
    oth: { get: () => (20 + .001 * merchants()) * cfoCost(), enumerable: true, configurable: true }, tech: { get: () => (90 + .003 * merchants()) * cfoCost(), enumerable: true, configurable: true } }); }
const arpuX = () => SIM.biz ? (SIM.biz.ax || 1) * (1 + .04 * (SIM.biz.pl || 0)) : 1;
{ const _fr = finRates; finRates = function () { const o = _fr(); if (SIM.biz) { const x = arpuX() * modF('arpu'); o.rec.rev *= x; o.ef.rev *= x; o.pay.rev *= 1 + (x - 1) * .6; } return o; }; }
{ const _c = churnM; churnM = function () { return Math.max(.6, _c() - .15 * platLv() + modA('churn')); }; }
const readiness = () => (.6 + .22 * prodLv()) * clamp(.7 + (SIM.kpi.product ?? 60) / 200, .7, 1.2);
const QSTEP = () => Math.max(40, Math.round(merchants() * .02));

// ---- state
const coreDef = () => ({ pl: 0, tl: 0, build: { prod: null, plat: null }, ax: 1, ideas: 0, rounds: 0, fl: null, mods: [], camp: [], campCd: {}, inc: null, nextInc: null, mw: null, luck: 1, incN: 0 });
{ const _is = initSim; initSim = function () { shareRaw(() => _is()); Object.assign(SIM.biz, coreDef()); }; }
{ const _ap = applySave; applySave = function (S) { shareRaw(() => _ap(S)); SIM.biz = Object.assign(coreDef(), SIM.biz); if (S.names) Object.entries(S.names).forEach(([id, [n, o]]) => { const a = SIM.byId[id]; if (a) { a.def.orig = o; a.name = a.def.name = n; } }); }; }
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.names = {}; SIM.agents.forEach(a => { if (a.def.orig && a.def.orig !== a.name) S.names[a.id] = [a.name, a.def.orig]; }); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; }; }

// ---- the engine, once a minute
function coreMinute() {
  const b = SIM.biz, F = SIM.fin; if (!b || !F || SIM.over || !b.build) return; const K = SIM.kpi, d = 1 / 1440, m = merchants();
  const sat = Math.max(.3, 1 - SIM.share / CORE.SAT);
  const push = CORE.PUSH * clamp((K.brand ?? 60) / 70, .4, 1.6) * clamp((K.pipeline ?? 60) / 70, .4, 1.6) * mktEff(F.mkt || 1) * leadMult(priceP()) * readiness() * sat * modF('push') * (b.luck || 1);
  const ref = m * CORE.REF * clamp(((K.nps ?? 60) - 35) / 45, 0, 1.5) * sat, lost = m * churnM() / 100 / 30, add = push + ref;
  b.fl = b.fl ? { add: b.fl.add + (add - b.fl.add) * .02, lost: b.fl.lost + (lost - b.fl.lost) * .02 } : { add, lost }; b.fl.net = b.fl.add - b.fl.lost;
  const dS = (add - lost) * d / b.market * 100; shareRaw(() => { SIM.share = Math.max(1, SIM.share + dS); });
  { const sumC = SIM.comps.reduce((s, c) => s + c.share, 0) || 1; if (dS > 0) SIM.comps.forEach(c => { c.share = Math.max(1, c.share - dS * .3 * c.share / sumC); }); else if (dS < 0) SIM.comps.forEach(c => { c.share += -dS * .25 * c.share / sumC; }); }
  ['prod', 'plat'].forEach(tr => { const B = b.build[tr]; if (!B) return; const k = tr === 'prod' ? 'product' : 'platform', o = owner(k);
    B.left -= (.6 + (K[k] ?? 60) / 120) * (1 + staffFx().innov * 2) * (o && !o.gone ? Math.sqrt(skillOf(o)) * moraleF(o) : .5) * d; if (B.left <= 0) finishBuild(tr, B); });
  if (b.tl) b.pay += .0004 * b.tl * d; if (b.pay > CORE.PAYMAX) b.pay = CORE.PAYMAX;
  const R = ROUNDS[b.rounds || 0]; if (R && m >= R[0]) { const RR = Math.round(R[1] * DF().round * cfoRound()); b.rounds++; if (window.fundingOffer) { fundingOffer(R, RR); return; } F.cash += RR; F.ledger.unshift({ min: SIM.min, label: 'Investment: ' + R[2], amt: -RR }); addXP(150, R[2]);
    toast('💰', `${R[2]}: +${fmtK(RR)}`, `Investors back POStown at ${R[0].toLocaleString('en-GB')} customers`, 'big'); emit('work', '💰', `${R[2]} closed: ${fmtK(R[1])} invested at ${R[0].toLocaleString('en-GB')} customers`, [], null, { big: true }); }
}
{ const _om = orgMinute; orgMinute = function () { _om(); coreMinute(); }; }
function startBuild(tr) {
  const b = SIM.biz, F = SIM.fin, L = tr === 'prod' ? PROD_LV : PLAT_LV, lv = tr === 'prod' ? b.pl : b.tl; if (b.build[tr]) return { ok: false, msg: 'A build is already under way' }; if (lv >= L.length) return { ok: false, msg: 'Fully built' };
  const [n, c, days] = L[lv]; if (F.cash < c + 200) return { ok: false, msg: 'Not enough cash headroom' };
  finOneOff((tr === 'prod' ? 'Product build: ' : 'Platform build: ') + n, c); b.build[tr] = { n, left: days, tot: days, lv: lv + 1 }; addXP(25, 'investing in the roadmap');
  toast(tr === 'prod' ? '🧩' : '⚙️', `Building: ${n}`, `−${fmtK(c)} · about ${days} days`); return { ok: true };
}
function finishBuild(tr, B) { const b = SIM.biz; b.build[tr] = null; if (tr === 'prod') b.pl++; else b.tl++; kpiAdd(tr === 'prod' ? 'product' : 'platform', 4); addXP(60 + B.lv * 15, 'shipped ' + B.n);
  toast('🚀', `Shipped: ${B.n}`, tr === 'prod' ? 'Sales can now sell more' : 'Platform is stronger', 'big'); emit('work', '🚀', `Shipped: ${B.n}`, [], null, { big: true }); }
// innovation: every product/platform project delivered lifts what each customer pays
{ const _adv = advanceProject; advanceProject = function (a, P) { const n0 = a.stats.projects; _adv(a, P); const b = SIM.biz;
    if (b && b.build && a.stats.projects > n0 && (P.kpi === 'product' || P.kpi === 'platform')) { b.ax = (b.ax || 1) + CORE.IDEA * (CORE.AXMAX - (b.ax || 1)) * moraleF(a) * 2 * (a.skill || 1); b.ideas = (b.ideas || 0) + 1; } }; }
// locks and quest scale
LEVERS.bank.can = () => platLv() >= 3 || SIM.biz.bankLive; LEVERS.bank.need = 'Needs Platform level 3 (Business-account rails)';
{ const _pl = pullLever; pullLever = function (id) { const L = LEVERS[id]; if (L.can && !L.can()) return { ok: false, msg: L.need || 'Locked' }; return _pl(id); }; }
ACH.push(['m10', '👥', '10k Customers', 'Reach 10,000 customers', () => merchants() >= 10000, 100], ['m15', '🚀', 'Series A', 'Reach 15,000 customers', () => merchants() >= 15000, 150], ['m25', '🌟', 'Series B', 'Reach 25,000 customers', () => merchants() >= 25000, 250],
  ['plat3', '⚙️', 'Bank-ready', 'Platform level 3', () => platLv() >= 3, 150], ['prod3', '🧩', 'Feature-rich', 'Product level 3', () => prodLv() >= 3, 150], ['ideas', '💡', 'Idea Factory', 'Ship 50 product and platform projects', () => (SIM.biz.ideas || 0) >= 50, 200]);

// ---- renaming
function nameFix(s) { if (typeof s !== 'string' || !SIM.agents) return s; const M = {}; for (const a of SIM.agents) { const o = a.def && a.def.orig; if (o && o !== a.name) M[o] = a.name; } const ks = Object.keys(M); if (!ks.length) return s; return s.replace(new RegExp('\\b(' + ks.join('|') + ')\\b', 'g'), (m) => M[m]); }
{ const _e = emit; emit = function (t, i, text, ids, pos, ex) { return _e(t, i, nameFix(text), ids, pos, ex); }; const _s = say; say = function (a, text, dur, opts) { return _s(a, nameFix(text), dur, opts); }; }
function renameDialog(id) {
  const a = SIM.byId[id]; if (!a) return; let d = document.getElementById('renm');
  if (!d) { d = document.createElement('div'); d.id = 'renm'; d.innerHTML = '<div class="box"><h3 style="margin-top:0">Rename</h3><div class="sm mut" id="renmT"></div><input type="text" id="renmI" maxlength="14" autocomplete="off" style="margin-top:8px"><div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" id="renmX">Cancel</button><button class="btn on" id="renmS">Save</button></div></div>'; document.body.appendChild(d);
    d.onclick = e => { if (e.target === d || e.target.id === 'renmX') d.style.display = 'none'; }; }
  d.dataset.id = id; document.getElementById('renmT').textContent = `${a.role}. Give them any name you like.`; const inp = document.getElementById('renmI'); inp.value = a.name; d.style.display = 'flex'; setTimeout(() => { inp.focus(); inp.select(); }, 30);
  const save = () => { const x = SIM.byId[d.dataset.id], nm = inp.value.replace(/[<>&"]/g, '').trim().slice(0, 14); if (!x || !nm) { d.style.display = 'none'; return; }
    x.def.orig = x.def.orig || x.name; x.name = x.def.name = nm; const v = UI.sc.views && UI.sc.views[x.id]; if (v && v.name) v.name.setText(nm + ' · ' + ((typeof SHORT !== 'undefined' && SHORT[x.id]) || x.def.short || ''));
    d.style.display = 'none'; toast('✏️', `Now called ${nm}`, x.role); if (window.autosave) autosave(); UI.renderRight && UI.renderRight(true); UI.renderTab(true); };
  document.getElementById('renmS').onclick = save; inp.onkeydown = e => { if (e.key === 'Enter') save(); else if (e.key === 'Escape') d.style.display = 'none'; e.stopPropagation(); };
}
{ const _rc = UI.rightClick; UI.rightClick = function (e) { const t = e.target.closest('[data-rename]'); if (t && SIM.selected) { renameDialog(SIM.selected); return; } return _rc.call(this, e); }; }

// ---- the Business tab (home): cash, customers, ARPU, and the levers that drive them
TABS.forEach(t => { if (t[0] === 'cust') t[1] = '📈 Business'; if (t[0] === 'org') t[1] = '👥 Team'; }); { const i = TABS.findIndex(t => t[0] === 'people'); if (i >= 0) TABS.splice(i, 1); TABS.splice(TABS.findIndex(t => t[0] === 'org') + 1, 0, ['office', '🏗 Office']); } UI.tab = 'cust';
custHTML = function () {
  const b = SIM.biz, F = SIM.fin, K = SIM.kpi, m = merchants(), a = arpuNow(), fl = flows(), P = b.fl || { add: 0, lost: 0, net: 0 }, sx = staffFx();
  const net = fl.n ? fl.net : P.net, add = fl.n ? fl.add : P.add, lost = fl.n ? fl.ch : P.lost, mo = F.rate.ebitda, mk = F.mkt, can = c => F.cash >= c + 200, tm = teamMorale();
  const cls = v => v >= 0 ? 'up' : 'dn', n0 = v => Math.round(v).toLocaleString('en-GB'), ar = v => v >= 0 ? '▲' : '▼';
  const av = k => { const o = owner(k); return o ? `<img class="av" src="${o.def.portrait}" title="${esc(o.name)} · ${esc(o.role)}">` : ''; };
  const by = (...ks) => ks.reduce((s, k) => s + (sx.by[k] || 0), 0);
  const sec = (ic, ttl, own, head, sub, body) => `<div class="card sec"><div class="row" style="gap:8px"><span style="font-size:20px">${ic}</span><div style="flex:1"><b>${ttl}</b><div class="sm mut">${own}</div></div><div style="text-align:right"><b style="font:700 16px var(--px)">${head}</b><div class="sm mut">${sub}</div></div></div>${body || ''}</div>`;
  const dv = (l, v, mx, col, t) => `<div class="dv"><span class="l">${l}</span><div class="bar"><i style="left:0;width:${clamp(v / mx * 100, 0, 100)}%;background:${col}"></i></div><span class="r">${t}</span></div>`;
  const btn = (id, ic, label, cost, cd, can_, tip) => `<button class="btn" data-lever="${id}" ${cd > 0 || !can_ ? 'disabled' : ''} title="${esc(tip)}">${ic} ${label} · ${fmtK(cost)}${cd > 0 ? ` (${cd.toFixed(1)}d)` : ''}</button>`;
  const lvB = id => { const L = LEVERS[id], c = lv(L, 'cost'), locked = L.can && !L.can(); return btn(id, L.icon, esc(lv(L, 'label')), c, b.cd[id] || 0, can(c) && !locked, locked ? L.need : lv(L, 'desc')); };
  const track = (tr, ttl, own, L, cur, perk) => { const B = b.build[tr], nx = L[cur];
    if (B) return `<div class="row" style="gap:8px;margin-top:6px"><div style="flex:1"><b>${ttl} ${cur + 1}</b> · ${esc(B.n)}<div class="bar"><i style="width:${Math.round((1 - B.left / B.tot) * 100)}%"></i></div></div><span class="sm mut">${Math.max(0, B.left).toFixed(1)}d left</span></div>`;
    if (!nx) return `<div class="row sm mut" style="margin-top:6px">✅ ${ttl} fully built</div>`;
    return `<div class="row" style="gap:8px;margin-top:6px"><div style="flex:1"><b>${ttl} ${cur}/${L.length}</b><div class="sm mut">Next: ${esc(nx[0])} — ${esc(perk(cur))}</div></div><button class="btn" data-up="${tr}" ${can(nx[1]) ? '' : 'disabled'} title="${nx[2]} days of work; faster with a strong, happy ${own} team">Build · ${fmtK(nx[1])}</button></div>`; };
  const R = ROUNDS[b.rounds || 0], top = TOP(), lead = SIM.share - top.share, hold = SIM.flags.hold || 0;
  const goal = R ? `⭐ <b>${R[2]}</b> at ${R[0].toLocaleString('en-GB')} customers: <b>+${fmtK(Math.round(R[1] * DF().round))}</b> cash<div class="bar"><i style="width:${clamp(m / R[0] * 100, 0, 100)}%"></i></div>` : `🏁 Hold #1 with a 2-point lead for 30 days: <b>${hold.toFixed(1)}/30</b><div class="bar"><i style="width:${clamp(hold / 30 * 100, 0, 100)}%"></i></div>`;
  const runway = mo < 0 ? ` · ${Math.max(0, F.cash / -mo).toFixed(1)} months left` : '';
  const sales = by('sales_exec', 'mkt_mgr'), builders = by('dev', 'qa', 'payeng', 'designer', 'data'), keepers = by('support', 'retention', 'onboard');
  return `<div class="tiles3">
    <div class="tile k"><small>💷 Cash</small><b class="${F.cash < 400 ? 'dn' : ''}">${fmtK(F.cash)}</b><small class="${cls(mo)}">${ar(mo)} ${fmtK(Math.abs(mo))}/mo${runway}</small></div>
    <div class="tile k"><small>👥 Customers</small><b>${n0(m)}</b><small class="${cls(net)}">${ar(net)} ${n0(Math.abs(net))}/day</small></div>
    <div class="tile k"><small>🏷 ARPU</small><b>£${a.tot.toFixed(0)}</b><small>per customer a month</small></div></div>
  ${nowHTML()}<div class="card goal"><div class="sm mut" style="margin-bottom:2px">#${1 + SIM.comps.filter(c => c.share > SIM.share).length} of 8 · you ${SIM.share.toFixed(1)}% · ${esc(top.name)} ${top.share.toFixed(1)}%</div>${goal}</div>
  ${sec('🎯', '1 · Win customers', av('brand') + av('pipeline') + (sales ? ` +${sales} hire${sales > 1 ? 's' : ''}` : ''), '+' + n0(add) + '/day', `${(readiness() * 100).toFixed(0)}% of sales potential`,
    `<div class="sm" style="margin:6px 0 4px">Marketing ${fmtK(FIN.mkt * mk)}/mo: more leads, more cost</div><div class="row" style="flex-wrap:wrap;gap:5px">${[.7, 1, 1.3, 1.6].map(v => `<button class="btn ${Math.abs(mk - v) < .01 ? 'on' : ''}" data-cmkt="${v}">×${v}</button>`).join('')}</div>${campHTML()}${readiness() < .85 ? '<div class="sm mut" style="margin-top:4px">Sales is held back by the product. Build more below.</div>' : ''}`)}
  ${sec('🛠️', '2 · Build more to sell', av('product') + av('platform') + (builders ? ` +${builders} hire${builders > 1 ? 's' : ''}` : ''), `P${prodLv()} · T${platLv()}`, 'costs cash and time',
    track('prod', 'Product', 'product', PROD_LV, prodLv(), () => 'sells more') + track('plat', 'Platform', 'tech', PLAT_LV, platLv(), c => PLAT_LV[c][3]))}
  ${sec('📈', '3 · Earn more per customer', av('product') + av('platform'), '£' + a.tot.toFixed(0), `innovation +${Math.round(((b.ax || 1) * (1 + .04 * prodLv()) - 1) * 100)}%`,
    dv('Software', a.sw, a.tot, '#7be07a', '£' + a.sw.toFixed(0)) + dv('Payments', a.pay, a.tot, '#7ab0ff', '£' + a.pay.toFixed(0)) + dv('Banking', a.bank, a.tot, '#5fd8c8', '£' + a.bank.toFixed(0)) +
    `<div class="sm mut" style="margin:4px 0">${b.ideas || 0} ideas shipped. Your CPO and CTO lift ARPU by shipping. Payments ${(b.pay * 100).toFixed(0)}% · banking ${b.bankLive ? (b.bank * 100).toFixed(0) + '%' : 'not launched'}.</div><div class="row" style="flex-wrap:wrap;gap:5px">${lvB('pay')}${lvB('bank')}</div>`)}
  ${sec('🛟', '4 · Keep customers', av('nps') + (keepers ? ` +${keepers} hire${keepers > 1 ? 's' : ''}` : ''), churnM().toFixed(1) + '%/mo', `−${n0(lost)}/day lost · NPS ${Math.round(K.nps)}`, `<div class="row" style="flex-wrap:wrap;gap:5px;margin-top:6px">${lvB('keep')}</div>`)}
  ${sec('🙂', '5 · Your people', `${tm.e.toFixed(0)}% motivated`, '×' + tm.f.toFixed(2), 'output', `<div class="sm mut" style="margin-top:4px">Happy people work harder and faster; low morale cuts output sharply. Hire the right roles in 🏢 Org.</div><div class="row" style="margin-top:6px"><button class="btn" data-goto="org">👥 Hire &amp; manage</button><button class="btn" data-goto="office">🏗 Office perks</button></div>`)}`;
};
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-up]'); if (t) { const r = startBuild(t.dataset.up); if (!r.ok) toast('⚠️', 'Can’t do that yet', r.msg, 'bad'); this.renderTab(true); return; } return _bc.call(this, e); }; }

// ---- always-visible strip: cash, customers, ARPU, next goal
{ const el = document.createElement('div'); el.id = 'mbar'; el.title = 'Open the Business tab'; el.onclick = () => document.querySelector('#tabs [data-t=cust]').click(); document.body.appendChild(el);
  setInterval(() => { if (!SIM.biz || !SIM.fin || SIM.fin.rate === undefined || !SIM.biz.build) return; let h; try { const F = SIM.fin, mo = F.rate.ebitda, f = flows(), net = f.n ? f.net : (SIM.biz.fl ? SIM.biz.fl.net : 0), R = ROUNDS[SIM.biz.rounds || 0], m = merchants();
    h = `<span title="Cash in the bank">💷 <b>${fmtK(F.cash)}</b> <em class="${mo >= 0 ? 'up' : 'dn'}">${mo >= 0 ? '▲' : '▼'}${fmtK(Math.abs(mo))}/mo</em></span><span title="Customers and net change a day">👥 <b>${m.toLocaleString('en-GB')}</b> <em class="${net >= 0 ? 'up' : 'dn'}">${net >= 0 ? '▲' : '▼'}${Math.abs(Math.round(net))}/day</em></span><span title="Average revenue per customer per month">🏷 ARPU <b>£${arpuNow().tot.toFixed(0)}</b></span>${R ? `<span title="Next funding round">⭐ ${R[2]} at ${(R[0] / 1000)}k</span>` : ''}${typeof statusChips === 'function' ? statusChips() : ''}`; } catch (e) { return; } if (el._h !== h) { el.innerHTML = h; el._h = h; } }, 700); }

// ---- tabs: five that matter, the rest under More
{ const PRIM = ['cust', 'inbox', 'org', 'office', 'fin', 'god', 'feed'], _init = UI.init;
  UI.init = function (sc) { _init.call(this, sc); const tabs = document.getElementById('tabs'), left = document.getElementById('left'); if (!tabs) return;
    tabs.querySelectorAll('button').forEach(b => { if (!PRIM.includes(b.dataset.t)) b.classList.add('sec'); }); const mb = document.createElement('button'); mb.id = 'bMore'; mb.innerHTML = '<i>⋯</i>More'; tabs.appendChild(mb);
    const more = document.createElement('div'); more.id = 'more'; more.innerHTML = [...tabs.querySelectorAll('button.sec')].map(b => `<button class="chip" data-mt="${b.dataset.t}">${b.innerHTML}</button>`).join(''); tabs.after(more);
    const sync = () => { const sec = !PRIM.includes(UI.tab); mb.classList.toggle('on', sec); more.classList.toggle('open', sec || more.dataset.o === '1'); more.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.mt === UI.tab)); };
    mb.onclick = e => { e.stopPropagation(); more.dataset.o = more.dataset.o === '1' ? '0' : '1'; sync(); };
    more.onclick = e => { const c = e.target.closest('.chip'); if (!c) return; more.dataset.o = '0'; tabs.querySelector(`[data-t=${c.dataset.mt}]`).click(); setTimeout(sync, 0); };
    tabs.addEventListener('click', () => setTimeout(sync, 0)); sync(); };
}

// ---- long tabs fold their sections away (open state is remembered)
UI.openSecs = new Set();
function collapseSecs(keep) {
  const b = document.getElementById('tabbody'); if (!b) return;
  [...b.querySelectorAll(':scope > h3')].forEach(h => { const t = h.textContent.trim(); if (keep.some(k => t.includes(k))) return;
    const det = document.createElement('details'), sum = document.createElement('summary'); sum.innerHTML = h.innerHTML; det.appendChild(sum); const mv = []; let n = h.nextSibling; while (n && !(n.nodeType === 1 && n.tagName === 'H3')) { mv.push(n); n = n.nextSibling; }
    mv.forEach(x => det.appendChild(x)); const key = t.replace(/[\d/]+/g, '').trim(); if (UI.openSecs.has(key)) det.open = true; det.ontoggle = () => { det.open ? UI.openSecs.add(key) : UI.openSecs.delete(key); }; h.replaceWith(det); });
}
{ const _rt = UI.renderTab; UI.renderTab = function (f) { const r = _rt.call(this, f); if (this.tab === 'org' && !document.querySelector('#tabbody > details')) collapseSecs(['Hire', 'What your hires deliver', 'Team ·', 'Needs attention', 'Executive']); return r; }; }

// ---- Office tab: physical investments only
UI.renderOffice = function (force) {
  const F = SIM.fin, n = Object.keys(SIM.office || {}).length, tot = (typeof OFFICE !== 'undefined') ? OFFICE.length : 0;
  const html = `<div class="tiles"><div class="tile"><small>💷 Cash</small><b>${fmtK(F.cash)}</b><small>spare for the office</small></div><div class="tile"><small>🏗 Bought</small><b>${n} / ${tot}</b><small>perks, kit and big projects</small></div></div><div class="sm mut" style="margin-bottom:6px">Physical investments make people happier and more productive. Staff use them during the day.</div>${officeHTML()}`;
  this.setHTML('office', html, force);
};
{ const _ro = UI.renderOrg; UI.renderOrg = function (f) { return this.tab === 'office' ? this.renderOffice(f) : _ro.call(this, f); };
  const _rt2 = UI.renderTab; UI.renderTab = function (f) { if (this.tab === 'office') { this.renderOffice(f); if (!document.querySelector('#tabbody > details')) collapseSecs(['Campus']); return; } return _rt2.call(this, f); }; }
