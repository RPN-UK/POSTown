// ===== Money & customers: the funnel (find → keep → monetise → fund) made visible, with real churn =====
// Merchants still come from market share. This layer adds churn as a live force, tracks daily adds/churn, and shows who owns each step.
const CHURN_BASE = 1.6;
const priceNow = () => (typeof priceP === 'function' ? priceP() : 1);
function churnM() { const K = SIM.kpi; return clamp(1.4 + (100 - K.nps) * .04 + Math.max(0, priceNow() - 1) * 8 + Math.max(0, .9 - priceNow()) * 3 - (typeof staffFx === 'function' ? staffFx().churn : 0), 1, 7); }
const owner = k => SIM.agents.find(a => a.kpiKey === k);
const _isCu = initSim; initSim = function () { _isCu(); SIM.cu = { log: [], day: SIM.day(), m0: merchants(), t0: SIM.min }; };
LEVERS.keep = { icon: '🛟', label: 'Retention push', cost: 70, cd: 4, desc: 'Account-manager calls and a fix-it sprint: NPS +2, churn falls', can: () => true, run: () => { kpiAdd('nps', 2); } };
{ const _omCu = orgMinute; orgMinute = function () {
  _omCu(); const cu = SIM.cu, b = SIM.biz; if (!cu || !b) return;
  if (b.cd.keep > 0) b.cd.keep -= 1 / 1440;
  // churn above/below the baseline now moves share (4x weight so it matters against ~hundreds of new merchants a day)
  const d = SIM.day(); if (cu.day !== d) { const m = merchants(), net = m - cu.m0, ch = Math.round(cu.m0 * churnM() / 100 / 30); cu.log.push({ d: cu.day, net, ch, add: net + ch, m }); if (cu.log.length > 40) cu.log.shift(); cu.day = d; cu.m0 = m; cu.t0 = SIM.min; }
}; }
function flows() { const cu = SIM.cu, L = cu.log.slice(-7), m = merchants();
  if (L.length) { const n = L.length, net = L.reduce((s, x) => s + x.net, 0) / n, ch = L.reduce((s, x) => s + x.ch, 0) / n; return { net, ch, add: net + ch, n }; }
  const days = (SIM.min - cu.t0) / 1440; if (days < .08) return { net: 0, ch: Math.round(m * churnM() / 100 / 30), add: Math.round(m * churnM() / 100 / 30), n: 0 };
  const net = (m - cu.m0) / days, ch = m * churnM() / 100 / 30; return { net, ch, add: net + ch, n: 0 }; }
function moneyNow() { const F = SIM.fin, R = finRates(), rev = Object.values(R).reduce((s, x) => s + x.rev, 0), e = F.rate.ebitda, a = arpuNow(), fl = flows(), ch = churnM();
  return { F, R, rev, cost: rev - e, e, cash: F.cash, run: e < 0 ? F.cash / -e : 99, inv: Math.max(0, F.cash - 2500), a, fl, ch, ltv: a.tot / (ch / 100) }; }
const dotc = ['#ff7a7a', '#ffd24a', '#7be07a'];
function custHTML() {
  const M = moneyNow(), K = SIM.kpi, b = SIM.biz, F = M.F, m = M.a.m, fl = M.fl, mk = F.mkt, x = mtd();
  const leadsM = 1200 * (K.brand / 100) * Math.sqrt(mk), conv = .22 * clamp(K.pipeline / 80, .5, 1.2), cac = x.cac;
  const sg = (v, g, w) => v >= g ? 2 : v >= w ? 1 : 0, sgl = (v, g, w) => v <= g ? 2 : v <= w ? 1 : 0;
  const O = k => { const a = owner(k); return a ? `<img src="${a.def.portrait}" style="width:22px;height:22px;vertical-align:middle;border-radius:4px"> <b>${a.name}</b>` : '—'; };
  const step = (ic, ttl, own, val, sub, r, extra) => `<div class="card"><div class="row" style="gap:8px"><span style="font-size:20px">${ic}</span><div style="flex:1"><b>${ttl}</b><div class="sm mut">${own}</div></div><div style="text-align:right"><b style="font-size:15px">${val}</b><div class="sm mut">${sub}</div></div><span style="width:9px;height:9px;border-radius:50%;background:${dotc[r]}"></span></div>${extra || ''}</div>`;
  const L = SIM.cu.log.slice(-21), mx = Math.max(60, ...L.map(z => Math.max(z.add, z.ch)));
  const spark = L.length < 2 ? '<div class="sm mut">Daily history appears after a couple of days.</div>' : `<svg viewBox="0 0 ${L.length * 10} 44" style="width:100%;height:56px">${L.map((z, i) => `<rect x="${i * 10 + 1}" y="${22 - z.add / mx * 21}" width="8" height="${z.add / mx * 21}" fill="#7be07a"/><rect x="${i * 10 + 1}" y="22" width="8" height="${z.ch / mx * 21}" fill="#ff7a7a"/>`).join('')}<line x1="0" x2="${L.length * 10}" y1="22" y2="22" stroke="#888" stroke-width=".5"/></svg><div class="sm mut">Green: new merchants a day. Red: merchants lost a day. Last ${L.length} days.</div>`;
  const mkBtn = v => `<button class="btn ${Math.abs(mk - v) < .01 ? 'on' : ''}" data-cmkt="${v}" ${Math.abs(mk - v) < .01 ? 'style="outline:2px solid var(--ac2)"' : ''}>×${v}</button>`;
  const lvB = id => { const Lv = LEVERS[id], c = lv(Lv, 'cost'), cd = b.cd[id] || 0; return `<button class="btn" data-lever="${id}" ${cd > 0 ? 'disabled' : ''} title="${esc(lv(Lv, 'desc'))}">${Lv.icon} ${esc(lv(Lv, 'label'))} · ${fmtK(c)}${cd > 0 ? ` (${cd.toFixed(1)}d)` : ''}</button>`; };
  const bars = [['Hardware', M.R.hw, '#ffb86a'], ['Software', M.R.rec, '#7be07a'], ['Payments', M.R.pay, '#7ab0ff'], ['Banking', M.R.ef, '#5fd8c8']], bmx = Math.max(1, ...bars.map(z => z[1].rev));
  const tips = [];
  if (M.ch > 3.2) tips.push(['🛟', `Churn is ${M.ch.toFixed(1)}% a month: a retention push or a pricing review would stop the leak`]);
  if (M.inv > 1500 && mk < 1.3) tips.push(['📣', `${fmtK(M.inv)} spare cash: raise marketing to ×1.3 for more leads`]);
  if (!b.bankLive && M.inv > 600) tips.push(['🏦', 'Launch the Business Account: a new revenue line on every merchant']);
  if (b.pay < .5 && M.inv > 400) tips.push(['💳', `Only ${(b.pay * 100).toFixed(0)}% of merchants use our payments: a migration push lifts ARPU`]);
  if (M.run < 4) tips.push(['⚠️', `Only ${M.run.toFixed(1)} months of runway: pause big spending until EBITDA turns`]);
  if (!tips.length) tips.push(['✅', 'Funnel looks healthy. Keep the levers on cooldown and watch churn.']);
  return `<h3>💰 Money &amp; customers</h3>
  <div class="tiles"><div class="tile"><small>Merchants</small><b>${m.toLocaleString('en-GB')}</b><small class="${fl.net >= 0 ? '' : 'bad'}">${fl.net >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(fl.net)).toLocaleString('en-GB')} a day net</small></div>
  <div class="tile"><small>Revenue / month</small><b>${fmtK(M.rev)}</b><small>ARPU £${M.a.tot.toFixed(0)} × ${fmtM(m)} merchants</small></div>
  <div class="tile"><small>EBITDA / month</small><b class="${M.e < 0 ? 'bad' : ''}">${fmtKs(M.e)}</b><small>costs ${fmtK(M.cost)}</small></div>
  <div class="tile"><small>Cash to invest</small><b class="${M.inv < 500 ? 'bad' : ''}">${fmtK(M.inv)}</b><small>cash ${fmtK(M.cash)} · ${M.run >= 99 ? 'cash generative' : M.run.toFixed(1) + ' mo runway'}</small></div></div>
  <div class="card"><div class="sm"><b>The money loop:</b> win merchants → keep them → grow what each pays → bank the profit → reinvest in winning more. Each step has an owner.</div></div>
  ${step('🎯', '1 · Find merchants', O('brand') + ' (leads) · ' + O('pipeline') + ' (closing)', '+' + Math.round(fl.add).toLocaleString('en-GB') + '/day', `${Math.round(leadsM).toLocaleString('en-GB')} leads/mo · ${(conv * 100).toFixed(0)}% win · CAC £${Math.round(cac).toLocaleString('en-GB')}`, sg(K.brand + K.pipeline, 170, 140))}
  ${step('🛟', '2 · Keep them (churn)', O('nps') + ' (retention)', M.ch.toFixed(1) + '%/mo', `−${Math.round(fl.ch).toLocaleString('en-GB')} merchants a day · NPS ${Math.round(K.nps)}${typeof staffFx === "function" && staffFx().churn > .01 ? " · hires remove " + staffFx().churn.toFixed(2) + " pts" : ""}${priceNow() > 1.1 ? ' · price is pushing churn up' : ''}`, sgl(M.ch, 2.5, 3.5))}
  ${step('💳', '3 · Grow what each pays', O('platform') + ' (payments) · ' + O('product') + ' (banking)', '£' + M.a.tot.toFixed(0) + ' ARPU', `payments ${(b.pay * 100).toFixed(0)}% · banking ${b.bankLive ? (b.bank * 100).toFixed(0) + '%' : 'not launched'} · LTV £${Math.round(M.ltv).toLocaleString('en-GB')}`, sg(M.a.tot, 110, 85))}
  ${step('💷', '4 · Bank it and reinvest', O('cash') + ' (budget)', fmtKs(M.e) + '/mo', `LTV:CAC ${(M.ltv / Math.max(1, cac)).toFixed(1)}× · target 3×+`, sg(M.ltv / Math.max(1, cac), 3, 1.5))}
  <h3>📊 Merchants gained and lost</h3><div class="card"><div class="sm"><b class="" style="color:#7be07a">+${Math.round(fl.add).toLocaleString('en-GB')}</b> new · <b style="color:#ff7a7a">−${Math.round(fl.ch).toLocaleString('en-GB')}</b> churned = <b>${fl.net >= 0 ? '+' : '−'}${Math.abs(Math.round(fl.net)).toLocaleString('en-GB')}</b> net a day${fl.n ? ` (${fl.n}-day average)` : ' (so far today)'}</div>${spark}</div>
  <h3>💷 Where the revenue comes from</h3><div class="card">${bars.map(([n, r, c]) => `<div class="dv"><span class="l">${n}</span><div class="bar"><i style="left:0;width:${r.rev / bmx * 100}%;background:${c}"></i></div><span class="r">${fmtK(r.rev)}</span></div>`).join('')}<div class="sm mut" style="margin-top:4px">More merchants lift every line. Payments and banking also grow with attach rate.</div></div>
  <h3>🧭 Where to invest next</h3>${tips.map(t => `<div class="adv"><i>${t[0]}</i><span>${esc(t[1])}</span></div>`).join('')}
  <div class="card"><div class="sm"><b>Marketing spend</b> (${fmtK(FIN.mkt * mk)}/mo): more leads, more cost</div><div class="row" style="flex-wrap:wrap;gap:5px;margin-top:4px">${[.7, 1, 1.3, 1.6].map(mkBtn).join('')}</div>
  <div class="sm" style="margin-top:8px"><b>Growth levers</b></div><div class="row" style="flex-wrap:wrap;gap:5px;margin-top:4px">${lvB('acq')}${lvB('keep')}${lvB('pay')}${lvB('bank')}</div></div>`;
}
TABS.splice(1, 0, ['cust', '💰 Money']);
UI.renderCust = function (force) { const html = custHTML(), b = $('#tabbody'); if (!force && b.dataset.k === html) return; const st = b.scrollTop; b.innerHTML = html; b.dataset.k = html; b.scrollTop = st; this._k = null; };
{ const _rt = UI.renderTab; UI.renderTab = function (f) { if (this.tab === 'cust') { try { return this.renderCust(f); } catch (e) { console.warn(e); return; } } return _rt.call(this, f); };
  const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-cmkt]'); if (t) { SIM.fin.mkt = +t.dataset.cmkt; toast('📣', 'Marketing set to ×' + t.dataset.cmkt, `${fmtK(FIN.mkt * SIM.fin.mkt)} a month`); this.renderTab(true); return; } return _bc.call(this, e); }; }
{ const _ad = advice; advice = function () { const out = _ad(), c = churnM(); if (c > 3.4) out.unshift({ i: '🛟', t: `Churn is ${c.toFixed(1)}% a month: merchants are leaving faster than they should`, tab: 'cust' }); return out.slice(0, 5); }; }
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.cu = SIM.cu; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; };
  const _ap = applySave; applySave = function (S) { _ap(S); if (S.cu) SIM.cu = Object.assign({ log: [], day: SIM.day(), m0: merchants(), t0: SIM.min }, S.cu); }; }
// ---- always-visible money strip over the map
