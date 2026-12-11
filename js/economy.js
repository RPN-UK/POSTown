// ===== Economy rebalance: realistic prices, more ways to earn, cash levers =====
const ECO = () => { const b = SIM.biz; return b.eco || (b.eco = { plans: 0, prepayCd: 0, credits: [], grants: {}, prepaid: 0 }); };
// ---- new income lines (flow through the normal P&L, cash and reports)
Object.assign(FIN.lines, {
  apps: { label: 'Marketplace apps (revenue share)', fc: 0, cogs: .1, kpi: 'product', col: '#c8a0ff' },
  svc: { label: 'Onboarding and services', fc: 0, cogs: .55, kpi: 'nps', col: '#ffd27a' },
  plans: { label: 'Premium support plans', fc: 0, cogs: .5, kpi: 'nps', col: '#ff9ec7' },
  data: { label: 'Data and insights', fc: 0, cogs: .12, kpi: 'product', col: '#9ee0ff' } });
const NEWL = ['apps', 'svc', 'plans', 'data'];
function ecoStreams() { const b = SIM.biz, E = ECO(), m = merchants() / 1000, live = Object.keys((b.rnd && b.rnd.live) || {}).length, adds = (b.fl && b.fl.add) || 0;
  return { apps: m * (.4 + .3 * live) * ((b.pl || 0) >= 4 ? 1.5 : 1), svc: adds * 30 * .12, plans: E.plans ? m * Math.min(1, (SIM.day() - E.plans) / 60) * .08 * 29 : 0, data: (b.rnd && b.rnd.live && b.rnd.live.insight) ? m * 1.5 : 0 }; }
{ const _fr = finRates; finRates = function () { const o = _fr(); try { const v = SIM.biz && SIM.biz.build ? ecoStreams() : {}; const mf = SIM.macro && SIM.min < SIM.macro.until ? SIM.macro.f : 1; NEWL.forEach(k => { const r = (v[k] || 0) * mf; o[k] = { fc: r, rev: r, kEff: 0, sEff: 0, K: 1, sf: 1 }; }); } catch (e) { NEWL.forEach(k => { o[k] = { fc: 0, rev: 0, kEff: 0, sEff: 0, K: 1, sf: 1 }; }); } return o; }; }
{ const _ft = finTick; finTick = function () { try { const A = SIM.fin && SIM.fin.acc; if (A) ['rev', 'fc', 'kEff', 'sEff'].forEach(g => { if (A[g]) NEWL.forEach(k => { if (typeof A[g][k] !== 'number') A[g][k] = 0; }); }); } catch (e) { } return _ft(); }; }

// ---- realistic prices (about 20 to 25 percent lower than before) and a steadier base
PROD_LV.forEach(r => { r[1] = Math.round(r[1] * .8); }); PLAT_LV.forEach(r => { r[1] = Math.round(r[1] * .8); });
CAMPS.forEach(c => { c.c = Math.round(c.c * .75); }); PLAYS.forEach(p => { p.c = Math.max(5, Math.round(p.c * .8)); });
for (let i = 1; i < CAMP_COST.length; i++) { CAMP_COST[i] = Math.round(CAMP_COST[i] * .72); CAMP_RUN[i] = +(CAMP_RUN[i] * .7).toFixed(1); }
FEATS.forEach(f => { f.c = Math.round(f.c * .85); });
FIN.wider = 125; FIN.tech = 100; FIN.ga = 40; FIN.oth = 24; FIN.lines.rec.fc = 490; FIN.lines.hw.fc = 220;
ROUNDS.forEach(r => { r[1] = Math.round(r[1] * 1.3); });

// ---- R&D tax credit: 20% of R&D spend comes back a month later
{ const _f = finOneOff; finOneOff = function (label, amt) { const r = _f(label, amt); try { if (SIM.biz && SIM.biz.build && /^R&D:/.test(label) && amt > 0) ECO().credits.push({ due: SIM.min + 7 * 1440, amt: Math.round(amt * .2 * 10) / 10 }); } catch (e) { } return r; }; }

// ---- grants
DK.grant = { icon: '🏛️', title: d => `Innovation grant: ${fmtK(d.amt)} on offer`, body: d => 'A regional growth fund will back companies investing in product. It takes an afternoon of paperwork and no equity.',
  opts: d => [{ label: 'Submit the application', hint: `+${fmtK(d.amt)} cash, no equity`, run: () => { try { if (typeof spendFocus === 'function') spendFocus(1); } catch (e) { } SIM.fin.cash += d.amt; SIM.fin.ledger.unshift({ min: SIM.min, label: 'Innovation grant', amt: -d.amt }); return `${fmtK(d.amt)} grant awarded.`; } }, { label: 'Skip it', hint: 'No effort, no money', run: () => 'You let it pass.' }], expire: d => { } };

// ---- actions
function ecoAct(a) { const E = ECO(), b = SIM.biz;
  if (a === 'plans') { if (E.plans) return; if (SIM.fin.cash < 220) return toast('⚠️', 'Not enough cash', '', 'bad'); finOneOff('Premium support plans: launch', 20); E.plans = SIM.day(); sfx('coin'); toast('🎧', 'Premium support plans launched', 'Attach grows over 60 days', 'big'); }
  if (a === 'prepay') { if (SIM.min < E.prepayCd) return; const m = merchants(), cash = Math.round(m * .08 * arpuNow().tot * 6 * .9 / 1000); E.prepayCd = SIM.min + 60 * 1440; E.claw = { left: cash, per: Math.round(cash / 45 * 100) / 100, tot: (E.claw ? E.claw.left : 0) + 0 }; SIM.fin.cash += cash; SIM.fin.ledger.unshift({ min: SIM.min, label: 'Annual prepay offer', amt: -cash }); addMod("arpu", .96, 30, '🧾', 'Prepaid contracts', 'bad'); addMod("churn", -.15, 30, '🔒', 'Annual lock-in', 'good'); sfx('coin'); confetti(14); toast('🧾', `Annual prepay: +${fmtK(cash)} now`, 'Pulled forward from the next 6 weeks of revenue, plus a 4% dip', 'big'); } }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-eco]'); if (t) { ecoAct(t.dataset.eco); popRefresh && popRefresh(true); return; } return _bc.call(this, e); }; }
function ecoHTML() { const E = ECO(), R = finRates(), names = { apps: '🧩 Marketplace apps', svc: '🛠 Onboarding and services', plans: '🎧 Premium support plans', data: '📊 Data and insights' }, why = { apps: 'grows with live R&D features and customers', svc: 'fees from every new customer you win', plans: E.plans ? 'attach builds over 60 days' : 'launch it below', data: (SIM.biz.rnd && SIM.biz.rnd.live && SIM.biz.rnd.live.insight) ? 'live' : 'needs the Insight dashboard in R&D' };
  const pend = E.credits.reduce((s, c) => s + c.amt, 0), cd = Math.ceil((E.prepayCd - SIM.min) / 1440), est = Math.round(merchants() * .08 * arpuNow().tot * 6 * .9 / 1000);
  return `<div class="mk-h">💷 Ways to earn <span class="sm mut">all of these show in Financials</span></div><div><div style="margin-top:4px">${NEWL.map(k => { const v = Math.round(R[k].rev); return `<div class="sm" style="margin:3px 0;display:flex;gap:8px;align-items:baseline;${v < 1 ? 'opacity:.6' : ''}"><span style="flex:1">${names[k]}<br><span class="mut">${why[k]}</span></span>${v < 1 ? '<span class="mut">Not earning yet</span>' : `<b style="font-variant-numeric:tabular-nums">${fmtK(v)}/mo</b>`}</div>`; }).join('')}</div>
<div style="margin-top:6px"><button class="btn sm" data-eco="plans" ${E.plans || SIM.fin.cash < 220 ? 'disabled' : ''}>${E.plans ? '🎧 Support plans live' : '🎧 Launch support plans · £20k'}</button> <button class="btn sm" data-eco="prepay" ${cd > 0 ? 'disabled' : ''}>🧾 Annual prepay offer ${cd > 0 ? `(back in ${cd}d)` : `· about +${fmtK(est)} now`}</button></div>
<div class="sm mut" style="margin-top:4px">Prepay brings cash forward, so it is taken back from your income over the next 45 days, and trims revenue per customer by 4% for a month and locks customers in. R&amp;D tax credit pending: <b>${fmtK(Math.round(pend))}</b> (20% of R&amp;D spend returns after a week).</div></div>`; }
{ const _mh = marketHTML; marketHTML = function () { return _mh() + ecoHTML(); }; } POPS.market.html = () => marketHTML();

// ---- daily
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (!b || !b.build || !b.teamDone) return; const E = ECO(), d = SIM.day();
  E.credits = E.credits.filter(c => { if (SIM.min >= c.due) { SIM.fin.cash += c.amt; SIM.fin.ledger.unshift({ min: SIM.min, label: 'R&D tax credit', amt: -c.amt }); toast('🧪', `R&D tax credit: +${fmtK(c.amt)}`, ''); return false; } return true; });
  [[14, 120], [50, 180]].forEach(([gd, amt]) => { if (d >= gd && !E.grants[gd] && !SIM.decisions.some(x => x.kind === 'grant' && x.status === 'open')) { const dd = addDecision('grant', { amt }); if (dd) { E.grants[gd] = 1; dd.expires = SIM.min + 4 * 1440; } } });
} catch (e) { console.warn('economy', e); } }; }

// ===== Credit facility: draw and repay any time, interest charged on the balance =====
const LN = () => { const E = ECO(); return E.loan || (E.loan = { bal: 0, acc: 0, paid: 0, peak: 0, wk: 0 }); };
function loanLimit() { const R = finRates(), rev = Object.values(R).reduce((s, x) => s + x.rev, 0), d = SIM.day(), sh = d > 60 ? Math.max(.5, 1 - (d - 60) * .01) : 1; return Math.max(300, Math.round(rev * 1.5 * sh / 50) * 50); }
function debtNow() { const E = ECO(), J = SIM.biz.jny; return (E.loan ? E.loan.bal : 0) + (J && J.debt ? J.debt.left : 0); }
function loanApr() { const conf = (SIM.gov && SIM.gov.conf) || 60, util = LN().bal / Math.max(1, loanLimit()), eb = SIM.fin.rate.ebitda > 0 ? 0 : 1.5;
  return Math.round((5.5 + Math.max(0, 70 - conf) * .08 + util * 4 + eb + (LN().pen && SIM.min < LN().pen ? 2 : 0)) * 10) / 10; }
function loanDraw(n) { const L = LN(), room = loanLimit() - L.bal, amt = Math.min(n, room); if (amt < 10) return toast('⚠️', 'Facility is full', `Limit ${fmtK(loanLimit())}`, 'bad'); L.bal += amt; L.peak = Math.max(L.peak, L.bal); SIM.fin.cash += amt; finOneOff('Credit facility arrangement fee (1.5%)', Math.round(amt * .015 * 10) / 10); SIM.fin.ledger.unshift({ min: SIM.min, label: 'Credit facility drawdown', amt: -amt }); sfx('coin'); toast('🏦', `Drew ${fmtK(amt)}`, `Interest ${loanApr()}% a year`, ''); }
function loanRepay(n) { const L = LN(), amt = Math.min(n === 'all' ? L.bal : n, L.bal, Math.max(0, Math.floor(SIM.fin.cash - 100))); if (amt < 1) return toast('⚠️', 'Nothing to repay', L.bal ? 'Not enough cash' : 'Balance is zero', 'bad'); { const si = L.acc * amt / Math.max(1, L.bal); if (si > .05) { L.acc -= si; L.paid += si; finOneOff('Credit facility interest', Math.round(si * 10) / 10); } } L.bal -= amt; SIM.fin.cash -= amt; SIM.fin.ledger.unshift({ min: SIM.min, label: 'Credit facility repayment', amt }); sfx('coin'); toast('🏦', `Repaid ${fmtK(amt)}`, L.bal ? `Balance ${fmtK(L.bal)}` : 'Facility clear', ''); }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-loan]'); if (t) { const [a, v] = t.dataset.loan.split(':'); if (a === 'draw') loanDraw(+v); else loanRepay(v === 'all' ? 'all' : +v); popRefresh && popRefresh(true); return; } return _bc.call(this, e); }; }
function loanHTML() { const L = LN(), lim = loanLimit(), apr = loanApr(), room = lim - L.bal, wk = L.bal * apr / 100 / 52, u = Math.round(L.bal / lim * 100);
  const b = (a, v, lab, off) => `<button class="btn sm" data-loan="${a}:${v}" ${off ? 'disabled' : ''}>${lab}</button> `;
  return `<div class="mk-h">🏦 Credit facility <span class="sm mut">borrow when you need it, repay when you can</span></div><div>
<div class="sm" style="margin:4px 0">Drawn <b>${fmtK(Math.round(L.bal))}</b> of ${fmtK(lim)} limit · rate <b style="color:${u > 50 ? '#ffb86a' : 'inherit'}">${apr}% a year</b> · interest about £${(Math.round(wk * 10) / 10).toFixed(1)}k a week · paid so far £${L.paid.toFixed(1)}k</div><div style="height:6px;border-radius:3px;background:rgba(255,255,255,.12);margin:4px 0"><div style="height:100%;width:${Math.min(100, u)}%;border-radius:3px;background:${u > 80 ? '#ff7a6a' : u > 50 ? '#ffb86a' : '#7be07a'}"></div></div><div class="sm mut" style="margin-bottom:6px">The limit is 1.5 months of revenue and tightens after day 60. Each draw costs a 1.5% fee. The rate rises with a low investor confidence, a heavily drawn facility and a loss-making business.</div><div class="sm" style="margin:4px 0 2px"><b>Borrow</b></div>${b('draw', 100, '+£100k', room < 100)}${b('draw', 250, '+£250k', room < 250)}${b('draw', 500, '+£500k', room < 500)}${b('draw', 99999, 'Max', room < 10)}<div class="sm" style="margin:6px 0 2px"><b>Repay</b></div>${b('repay', 100, '−£100k', L.bal < 1)}${b('repay', 250, '−£250k', L.bal < 1)}${b('repay', 'all', 'Repay all', L.bal < 1)}</div>`; }
{ const _mh = marketHTML; marketHTML = function () { return _mh() + loanHTML(); }; } POPS.market.html = () => marketHTML();
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (!b || !b.build || !b.teamDone) return; const L = LN(); if (L.bal <= 0) { L.acc = 0; return; }
  L.acc += L.bal * loanApr() / 100 / 365; const lim = loanLimit();
  if (SIM.day() - L.wk >= 7) { L.wk = SIM.day(); const i = Math.round(L.acc * 10) / 10; if (i > 0) { L.acc = 0; L.paid += i; finOneOff('Credit facility interest', i); } }
  if (L.bal > lim * 1.05) { SIM.gov.conf = Math.max(0, SIM.gov.conf - 1); if (!L.warn) { L.warn = 1; emit('conflict', '🏦', `The bank notes the facility is over its limit (${fmtK(Math.round(L.bal))} vs ${fmtK(lim)}). Repay some before they act`, ['dan'], null, { big: true }); } } else L.warn = 0;
} catch (e) { console.warn('loan', e); } }; }
