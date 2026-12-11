// ===== Growth engine: merchants (POS customers) → ARPU via payments and banking =====
const MKT0 = 210000, PAY0 = .30, BANK0 = .05;
const newBiz = () => ({ market: MKT0, pay: PAY0, bank: BANK0, bankLive: false, cd: { acq: 0, pay: 0, bank: 0 }, peak: 0 });
const merchants = () => Math.round(SIM.share / 100 * (SIM.biz ? SIM.biz.market : MKT0));
const fmtM = n => n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(Math.round(n));
function arpuNow() { const R = finRates(), m = Math.max(1, merchants()); const sw = 1000 * R.rec.rev / m, pay = 1000 * R.pay.rev / m, bank = 1000 * R.ef.rev / m; return { sw, pay, bank, tot: sw + pay + bank, m }; }
// attach rates also scale payments / embedded-finance revenue
{ const _fr = finRates; finRates = function () { const o = _fr(), b = SIM.biz; if (b) { o.pay.rev *= Math.pow(b.pay / PAY0, .85); o.ef.rev *= Math.pow(b.bank / BANK0, .85); } return o; }; }
const _is4 = initSim; initSim = function () { _is4(); SIM.biz = newBiz(); };
const _om4 = orgMinute; orgMinute = function () {
  _om4(); const b = SIM.biz; if (!b) return; const K = SIM.kpi, d = 1 / 1440;
  const fp = ((K.platform + K.product) / 2 - 62) / 38; b.pay = clamp(b.pay + (fp > 0 ? .0030 : .0020) * fp * d, .05, .95);
  const fb = ((K.product + K.nps) / 2 - 60) / 40; b.bank = clamp(b.bank + (b.bankLive ? (fb > 0 ? .0013 : .0008) * fb : .00012) * d, .01, .6);
  b.market *= 1 + .003 / 30 * d; ['acq', 'pay', 'bank'].forEach(k => { if (b.cd[k] > 0) b.cd[k] -= d; });
};
// ---- levers the CEO can pull
const LEVERS = {
  acq: { icon: '📣', label: 'Merchant promo', cost: 90, cd: 3, desc: 'Free-hardware promo: wins about 130 merchants', can: () => true, run: () => { SIM.share += .06; kpiAdd('pipeline', 2); } },
  pay: { icon: '💳', label: 'Payments migration push', cost: 80, cd: 4, desc: 'Moves merchants onto POStown Payments: +1.2 pts attach', can: () => true, run: () => { SIM.biz.pay = Math.min(.95, SIM.biz.pay + .012); kpiAdd('platform', 1); } },
  bank: { icon: '🏦', label: () => SIM.biz.bankLive ? 'Banking push' : 'Launch POStown Business Account', cost: () => SIM.biz.bankLive ? 100 : 250, cd: 4, desc: () => SIM.biz.bankLive ? 'Cross-sells business accounts: +0.6 pts attach' : 'Unlocks banking: a new revenue line that lifts ARPU', can: () => true,
    run: () => { const b = SIM.biz; if (!b.bankLive) { b.bankLive = true; b.bank += .005; addXP(100, 'banking launched'); toast('🏦', 'POStown Business Account is live!', 'Banking attach will now grow with product & NPS', 'big'); emit('work', '🏦', 'POStown Business Account launched — merchants can now bank with us', [], null, { big: true }); } else { b.bank = Math.min(.6, b.bank + .006); kpiAdd('product', 1); } } }
};
const lv = (L, k) => typeof L[k] === 'function' ? L[k]() : L[k];
function pullLever(id) {
  const L = LEVERS[id], b = SIM.biz, cost = lv(L, 'cost'); if (b.cd[id] > 0) return { ok: false, msg: `On cooldown for ${b.cd[id].toFixed(1)} more days` };
  if (SIM.fin.cash < cost + 200) return { ok: false, msg: 'Not enough cash headroom' };
  finOneOff(lv(L, 'label'), cost); L.run(); b.cd[id] = L.cd; addXP(20, 'growth lever'); toast(L.icon, lv(L, 'label'), `−${fmtK(cost)} · ${lv(L, 'desc')}`); return { ok: true };
}
// ---- UI block (Goals + P&L)
function bizHTML() {
  const b = SIM.biz; if (!b) return ''; const a = arpuNow(), m = a.m, mx = Math.max(a.tot, 1);
  const prog = (v, tgt, col, txt) => `<div class="dv"><span class="l">${txt[0]}</span><div class="bar"><i style="left:0;width:${clamp(v / tgt * 100, 0, 100)}%;background:${col}"></i></div><span class="r">${txt[1]}</span></div>`;
  const nextM = [10000, 15000, 25000, 40000, 60000, 100000, 150000].find(x => x > m) || m, nextP = [.4, .5, .6, .75, .9].find(x => x > b.pay) || 1, nextB = [.1, .2, .3, .45].find(x => x > b.bank) || 1;
  const lvBtn = id => { const L = LEVERS[id], c = lv(L, 'cost'), cd = b.cd[id]; return `<button class="btn" data-lever="${id}" ${cd > 0 ? 'disabled' : ''} title="${esc(lv(L, 'desc'))}">${L.icon} ${esc(lv(L, 'label'))} · ${fmtK(c)}${cd > 0 ? ` (${cd.toFixed(1)}d)` : ''}</button>`; };
  return `<h3>🚀 Growth engine</h3><div class="card"><div class="tiles" style="margin:0 0 6px"><div class="tile"><small>Merchants on POStown</small><b>${m.toLocaleString('en-GB')}</b><small>${SIM.share.toFixed(1)}% of ${fmtM(b.market)} · next ${fmtM(nextM)}</small></div><div class="tile"><small>ARPU / merchant / month</small><b>£${a.tot.toFixed(0)}</b><small>software £${a.sw.toFixed(0)} · payments £${a.pay.toFixed(0)} · banking £${a.bank.toFixed(0)}</small></div></div>
    ${prog(a.sw, mx, '#7be07a', ['Software', '£' + a.sw.toFixed(0)])}${prog(a.pay, mx, '#7ab0ff', ['Payments', '£' + a.pay.toFixed(0)])}${prog(a.bank, mx, '#5fd8c8', ['Banking', '£' + a.bank.toFixed(0)])}
    <div style="height:6px"></div>${prog(b.pay, nextP, '#7ab0ff', ['💳 Payments attach', (b.pay * 100).toFixed(1) + '%'])}${prog(b.bank, nextB, '#5fd8c8', ['🏦 Banking attach', b.bankLive ? (b.bank * 100).toFixed(1) + '%' : 'not launched'])}
    <div class="sm mut" style="margin:4px 0">Customers come from share (pipeline, brand, retention). ARPU comes from getting each merchant onto <b>payments</b> and then <b>banking</b>, driven by platform, product and NPS.</div>
    <div class="row" style="flex-wrap:wrap;gap:5px">${lvBtn('acq')}${lvBtn('pay')}${lvBtn('bank')}</div></div>`;
}
// ---- hooks: click, advice, quests, achievements, save/load, top chip
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-lever]'); if (t) { const r = pullLever(t.dataset.lever); if (!r.ok) toast('⚠️', 'Can’t do that yet', r.msg, 'bad'); this.renderTab(true); return; } return _bc.call(this, e); }; }
{ const _ad = advice; advice = function () { const out = _ad(), b = SIM.biz, add = (i, t, tab) => out.unshift({ i, t, tab }); if (!b) return out;
  if (!b.bankLive && platLv() >= 3) add('🏦', 'Launch the POStown Business Account to unlock banking revenue and lift ARPU', 'goals'); else if (b.pay < .5 && b.cd.pay <= 0) add('💳', `Only ${(b.pay * 100).toFixed(0)}% of merchants are on POStown Payments — run a migration push`, 'goals');
  return out.slice(0, 5); }; }
ACH.push(
  ['m45', '👥', '45k Merchants', 'Reach 45,000 merchants', () => merchants() >= 45000, 100], ['m60', '👥', '60k Merchants', 'Reach 60,000 merchants', () => merchants() >= 60000, 200], ['m100', '🌍', '100k Merchants', 'Reach 100,000 merchants', () => merchants() >= 100000, 400],
  ['p40', '💳', 'Payments Take-off', 'Payments attach 40%', () => SIM.biz.pay >= .4, 100], ['p60', '💳', 'Payments Powerhouse', 'Payments attach 60%', () => SIM.biz.pay >= .6, 200], ['p80', '💎', 'Payments Monopoly', 'Payments attach 80%', () => SIM.biz.pay >= .8, 350],
  ['bank', '🏦', 'Now a Bank-ish', 'Launch the Business Account', () => SIM.biz.bankLive, 100], ['b10', '🏦', 'Banking Beachhead', 'Banking attach 10%', () => SIM.biz.bank >= .1, 150], ['b25', '🏛️', 'Banking Champion', 'Banking attach 25%', () => SIM.biz.bank >= .25, 300],
  ['a120', '📈', 'ARPU £120', 'ARPU reaches £120', () => arpuNow().tot >= 120, 150], ['a150', '🚀', 'ARPU £150', 'ARPU reaches £150', () => arpuNow().tot >= 150, 300],
  ['rev9', '💷', '£9m a Month', 'Monthly revenue run-rate £9m', () => { const R = finRates(); return Object.values(R).reduce((s, x) => s + x.rev, 0) >= 9000; }, 250]);
{ const BV = { merch: () => merchants(), arpu: () => arpuNow().tot, payq: () => SIM.biz.pay, bankq: () => SIM.biz.bankLive ? SIM.biz.bank : 0 };
  const _qv = qVal; qVal = o => BV[o.valf] ? BV[o.valf]() : _qv(o);
  QPOOL.push({ id: 'merch', t: () => `Win ${QSTEP()} new merchants (to ${(merchants() + QSTEP()).toLocaleString('en-GB')})`, thr: () => merchants() + QSTEP(), val: () => merchants(), xp: 55 },
    { id: 'arpu', t: () => `Lift ARPU to £${(arpuNow().tot + 1.5).toFixed(0)}`, thr: () => arpuNow().tot + 1.5, val: () => arpuNow().tot, xp: 50 },
    { id: 'payq', t: () => `Raise payments attach to ${((SIM.biz.pay + .006) * 100).toFixed(1)}%`, thr: () => SIM.biz.pay + .006, val: () => SIM.biz.pay, xp: 50 },
    { id: 'bankq', t: () => SIM.biz.bankLive ? `Raise banking attach to ${((SIM.biz.bank + .003) * 100).toFixed(1)}%` : 'Launch the POStown Business Account', thr: () => SIM.biz.bankLive ? SIM.biz.bank + .003 : .0001, val: () => SIM.biz.bankLive ? SIM.biz.bank : 0, xp: 60 }); }
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.biz = SIM.biz; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; };
  const _ap = applySave; applySave = function (S) { _ap(S); if (S.biz) SIM.biz = Object.assign(newBiz(), S.biz); }; }
{ const el = document.createElement('div'); el.id = 'biz'; el.title = 'Merchants · ARPU · payments & banking attach — open 🎮 Goals'; el.onclick = () => document.querySelector('#tabs [data-t=goals]').click(); document.getElementById('xp').after(el);
  setInterval(() => { if (!SIM.biz) return; const a = arpuNow(), h = `👥 <b>${fmtM(a.m)}</b> · £<b>${a.tot.toFixed(0)}</b> ARPU · 💳<b>${(SIM.biz.pay * 100).toFixed(0)}%</b> 🏦<b>${SIM.biz.bankLive ? (SIM.biz.bank * 100).toFixed(0) + '%' : '–'}</b>`; if (el._h !== h) { el.innerHTML = h; el._h = h; } }, 700); }

// ===== Role scorecards: top-3 KPIs for each person, month to date =====
function mtd() { const F = SIM.fin, A = F.acc, S = finSum(A), day = Math.max(.25, Math.min(30, (SIM.min - F.mStart) / 1440)), K = SIM.kpi, b = SIM.biz;
  const leads = Math.round(1200 * day / 30 * (K.brand / 100) * Math.sqrt(F.mkt)), conv = .22 * clamp(K.pipeline / 80, .5, 1.2), cust = Math.max(1, leads * conv);
  return { F, A, S, day, K, b, leads, fcLeads: 1200 * day / 30, cac: FIN.mkt * F.mkt * 1000 / Math.max(1, 1200 * (K.brand / 100) * Math.sqrt(F.mkt) * conv), newM: b ? merchants() - (b.m0 ?? merchants()) : 0 }; }
const pcs = v => (v >= 0 ? '+' : '') + v.toFixed(1) + '%', rate = (v, g, w) => v >= g ? 2 : v >= w ? 1 : 0;
const SCORE = {
  brand: [m => ({ l: 'Leads MTD', v: m.leads.toLocaleString('en-GB'), s: `plan ${Math.round(m.fcLeads).toLocaleString('en-GB')} · ${(m.leads / m.fcLeads * 100).toFixed(0)}%`, r: rate(m.leads / m.fcLeads, 1, .85) }),
    m => ({ l: 'CAC MTD', v: '£' + Math.round(m.cac).toLocaleString('en-GB'), s: 'target £1,450 · lower is better', r: m.cac <= 1450 ? 2 : m.cac <= 1700 ? 1 : 0 }),
    m => ({ l: 'Marketing spend', v: fmtK(m.A.mkt), s: `${(m.A.mkt / m.A.mktFc * 100).toFixed(0)}% of budget`, r: m.A.mkt <= m.A.mktFc * 1.05 ? 2 : 1 })],
  pipeline: [m => ({ l: 'Gross sales vs forecast', v: pcs((m.A.rev.hw / m.A.fc.hw - 1) * 100), s: `${fmtK(m.A.rev.hw)} of ${fmtK(m.A.fc.hw)}`, r: rate(m.A.rev.hw / m.A.fc.hw, 1, .85) }),
    m => ({ l: 'New merchants MTD', v: (m.newM >= 0 ? '+' : '') + m.newM.toLocaleString('en-GB'), s: `${merchants().toLocaleString('en-GB')} total`, r: m.newM > 80 ? 2 : m.newM >= 0 ? 1 : 0 }),
    m => ({ l: 'Win rate', v: (16 + m.K.pipeline * .22).toFixed(0) + '%', s: 'target 30%', r: rate(16 + m.K.pipeline * .22, 30, 24) })],
  nps: [m => ({ l: 'NPS / retention', v: Math.round(m.K.nps) + '%', s: 'of forecast', r: rate(m.K.nps, 90, 70) }),
    m => { const c = clamp(1.4 + (100 - m.K.nps) * .04, .8, 6); return { l: 'Monthly churn', v: c.toFixed(1) + '%', s: 'target under 2.5% · lower is better', r: c <= 2.5 ? 2 : c <= 3.5 ? 1 : 0 }; },
    m => ({ l: 'Recurring revenue vs forecast', v: pcs((m.A.rev.rec / m.A.fc.rec - 1) * 100), s: fmtK(m.A.rev.rec), r: rate(m.A.rev.rec / m.A.fc.rec, 1, .85) })],
  platform: [m => { const u = 99 + m.K.platform / 100 * .99; return { l: 'Payments uptime', v: u.toFixed(2) + '%', s: 'target 99.90%', r: rate(u, 99.9, 99.6) }; },
    m => ({ l: 'Payments revenue vs forecast', v: pcs((m.A.rev.pay / m.A.fc.pay - 1) * 100), s: fmtK(m.A.rev.pay), r: rate(m.A.rev.pay / m.A.fc.pay, 1, .85) }),
    m => ({ l: 'Payments attach', v: (m.b.pay * 100).toFixed(1) + '%', s: 'of merchants · target 60%', r: rate(m.b.pay, .6, .4) })],
  product: [m => ({ l: 'Roadmap delivery', v: Math.round(m.K.product) + '%', s: 'of forecast', r: rate(m.K.product, 90, 70) }),
    m => ({ l: 'Banking attach', v: m.b.bankLive ? (m.b.bank * 100).toFixed(1) + '%' : 'not launched', s: 'target 20%', r: !m.b.bankLive ? 0 : rate(m.b.bank, .2, .1) }),
    m => ({ l: 'Embedded finance vs forecast', v: pcs((m.A.rev.ef / m.A.fc.ef - 1) * 100), s: fmtK(m.A.rev.ef), r: rate(m.A.rev.ef / m.A.fc.ef, 1, .8) })],
  cash: [m => ({ l: 'EBITDA vs forecast', v: fmtKs(m.S.ebitda - m.S.febitda), s: `${fmtK(m.S.ebitda)} of ${fmtK(m.S.febitda)}`, r: m.S.ebitda >= m.S.febitda ? 2 : m.S.ebitda >= m.S.febitda - 100 ? 1 : 0 }),
    m => { const g = m.S.rev ? m.S.gp / m.S.rev * 100 : 0; return { l: 'Gross margin', v: g.toFixed(1) + '%', s: 'forecast ' + (m.S.fcRev ? m.S.fgp / m.S.fcRev * 100 : 0).toFixed(1) + '%', r: rate(g, 57, 52) }; },
    m => ({ l: 'Cash', v: fmtK(m.F.cash), s: m.F.rate.ebitda < 0 ? `${Math.max(0, m.F.cash / -m.F.rate.ebitda).toFixed(1)} months runway` : 'cash generative', r: m.F.cash > 3000 ? 2 : m.F.cash > 1500 ? 1 : 0 })],
  culture: [m => { const e = SIM.agents.reduce((s, a) => s + a.engage, 0) / Math.max(1, SIM.agents.length); return { l: 'Team engagement', v: Math.round(e) + '/100', s: 'target 80', r: rate(e, 80, 60) }; },
    m => ({ l: 'Culture index', v: Math.round(m.K.culture) + '%', s: 'of forecast', r: rate(m.K.culture, 90, 70) }),
    m => { const n = SIM.agents.filter(a => flightRisk(a) > .5).length; return { l: 'Flight risks', v: String(n), s: 'people likely to leave', r: n === 0 ? 2 : n <= 1 ? 1 : 0 }; }],
  strategy: [m => ({ l: 'Plan delivery', v: Math.round(m.K.strategy) + '%', s: 'of forecast', r: rate(m.K.strategy, 90, 70) }),
    m => ({ l: 'Company KPI average', v: Math.round(SIM.avg || 0) + '%', s: 'target 85%', r: rate(SIM.avg, 85, 70) }),
    m => { const fo = m.A.leadFc + m.A.wider + m.A.mktFc + m.A.tech + m.A.ga + m.A.oth, ao = m.A.lead + m.A.wider + m.A.mkt + m.A.tech + m.A.ga + m.A.oth + m.A.one; return { l: 'Operating costs vs plan', v: pcs((ao / fo - 1) * 100), s: fmtK(ao), r: ao <= fo * 1.02 ? 2 : ao <= fo * 1.1 ? 1 : 0 }; }]
};
{ const _om5 = orgMinute; orgMinute = function () { _om5(); const b = SIM.biz; if (b && SIM.fin && b.mStart !== SIM.fin.mStart) { b.mStart = SIM.fin.mStart; b.m0 = merchants(); } }; }
function scorecardsHTML() {
  const m = mtd(), dot = ['#ff7a7a', '#ffd24a', '#7be07a'];
  return `<h3>👤 Scorecards by role · month to date</h3><div class="sm mut" style="margin-bottom:6px">Each person’s top 3 measures. Green is on plan, amber is close, red needs attention.</div>` +
    SIM.agents.map(a => { const sc = SCORE[a.kpiKey]; if (!sc) return ''; return `<div class="card" data-sel="${a.id}"><div class="person" style="cursor:pointer;padding:0 0 4px"><img src="${a.def.portrait}" style="width:30px;height:30px"><div><b>${a.name}</b> ${roleTag(a)} <span class="mut sm">${BUILDINGS[a.def.desk[0]].short}</span></div></div>` +
      sc.map(f => { let x; try { x = f(m); } catch (e) { return ''; } return `<div class="row" style="padding:2px 0;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${dot[x.r]};flex:none"></span><span style="flex:1" class="sm">${x.l}<br><span class="mut" style="font-size:10px">${x.s}</span></span><b>${x.v}</b></div>`; }).join('') + '</div>'; }).join('');
}
{ const _rk = UI.renderKpi; UI.renderKpi = function (force) { _rk.call(this, force); const b = $('#tabbody'); if (b.dataset.k !== 'kpi') return; let s = b.querySelector('#sc'); if (!s) { b.insertAdjacentHTML('afterbegin', '<div id="sc"></div>'); s = b.querySelector('#sc'); } try { const h = scorecardsHTML(); if (s._h !== h) { s.innerHTML = h; s._h = h; } } catch (e) { console.warn(e); } }; }
