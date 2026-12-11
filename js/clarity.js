// ===== Clarity layer: every action and metric tied back to customers, ARPU, income and cash =====
// Core numbers: customers in, cash in the bank, income per month, ARPU. Everything else is explained through them.
const KN = { brand: 'Brand', pipeline: 'Pipeline', product: 'Product', platform: 'Platform', nps: 'NPS', culture: 'Culture', strategy: 'Strategy', cash: 'Cash KPI' };
const KWHY = {
  brand: ['Brand', 'More people hear about you, so more new customers arrive each day.'],
  pipeline: ['Pipeline', 'How many leads turn into customers. Also lifts hardware sales.'],
  product: ['Product', 'Makes customers choose you, and lifts software and finance income per customer.'],
  platform: ['Platform', 'Payments reliability: more payments income per customer and fewer outages.'],
  nps: ['NPS (happiness)', 'Happy customers stay (less churn) and recommend you (free new customers).'],
  culture: ['Culture', 'Happier staff. Staff output is multiplied by how engaged they are.'],
  strategy: ['Strategy', 'A scorecard measure only. It does not change customers or income directly.'],
  cash: ['Cash KPI', 'A scorecard measure only. Your real cash is the number in the bank.']
};
const f1 = v => { const a = Math.abs(v), s = v < 0 ? '−' : ''; return a >= 1000 ? s + '£' + (a / 1000).toFixed(2) + 'm' : a >= 10 ? s + '£' + Math.round(a) + 'k' : s + '£' + a.toFixed(1) + 'k'; };
const f1s = v => (v > 0 ? '+' : '') + f1(v);

// ---- the engine in one place (same formulas the game runs each minute)
function engCalc() { const b = SIM.biz, F = SIM.fin, K = SIM.kpi, m = merchants(), sat = Math.max(.3, 1 - SIM.share / CORE.SAT);
  const push = CORE.PUSH * clamp((K.brand ?? 60) / 70, .4, 1.6) * clamp((K.pipeline ?? 60) / 70, .4, 1.6) * Math.sqrt(F.mkt || 1) * readiness() * sat * modF('push') * (b.luck || 1);
  const ref = m * CORE.REF * clamp(((K.nps ?? 60) - 35) / 45, 0, 1.5) * sat, lost = m * churnM() / 100 / 30, R = finRates(), rev = Object.values(R).reduce((s, x) => s + x.rev, 0);
  return { m, push, ref, add: push + ref, lost, net: push + ref - lost, rev, arpu: arpuNow().tot, R }; }
function kpiImpact(k, d) { const K = SIM.kpi, v0 = K[k] ?? 60, A = engCalc(); K[k] = clamp(v0 + d, 5, 100); const B = engCalc(); K[k] = v0; const cust = (B.net - A.net) * 30; return { cust, rev: B.rev - A.rev, inc: (B.rev - A.rev) + cust * A.arpu / 1000 }; }
function parseValue(t, cost) { if (!t) return null; let cust = 0, inc = 0, hit = false, m, A = null; const E = () => A || (A = engCalc());
  const kre = /(Brand|Pipeline|Product|Platform|NPS|Culture|Strategy)\s*([+−\-]\s?\d+(?:\.\d+)?)/gi;
  while ((m = kre.exec(t))) { const d = parseFloat(m[2].replace('−', '-').replace(/\s/g, '')); if (!isFinite(d)) continue; const I = kpiImpact(m[1].toLowerCase(), d); cust += I.cust; inc += I.inc; hit = true; }
  if ((m = /sales\s*[×x]\s?(\d+(?:\.\d+)?)\s*for\s*(\d+)\s*days?/i.exec(t))) { const c = E().push * (+m[1] - 1) * +m[2]; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /sales\s*([+−\-]\d+)%\s*for\s*(\d+)\s*days?/i.exec(t))) { const p = parseFloat(m[1].replace('−', '-')) / 100, c = E().push * p * +m[2]; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /churn\s*[−\-]\s?(\d+(?:\.\d+)?)\s*pts?\s*for\s*(\d+)\s*days?/i.exec(t))) { const c = E().m * +m[1] / 100 / 30 * +m[2]; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /up to (\d+) new customers/i.exec(t))) { const c = +m[1] * .6; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /ARPU\s*([+−\-]\d+(?:\.\d+)?)%/i.exec(t))) { inc += E().rev * parseFloat(m[1].replace('−', '-')) / 100; hit = true; }
  if (!hit) return null; return { cust, inc, cost, text: valText(cust, inc, cost) }; }
function valText(cust, inc, cost) { if (Math.abs(cust) < .6 && Math.abs(inc) < .4) return 'little direct effect on customers or income (it is a scorecard or morale measure)';
  const bits = []; if (Math.abs(cust) >= .6) bits.push(`${cust > 0 ? '+' : '−'}${Math.round(Math.abs(cust)).toLocaleString('en-GB')} customers`); bits.push(`${f1s(Math.round(inc * 10) / 10)}/mo income`);
  if (cost > 0 && inc > .3) bits.push(`pays back in about ${Math.max(1, Math.round(cost / (inc / 30)))} days`); return bits.join(' · '); }
const costIn = s => { const m = /£(\d+(?:\.\d+)?)k/.exec(s || ''); return m ? +m[1] : 0; };
function annot(h, label) { try { const t = (h || '') + ' ' + (label || ''), v = parseValue(t, costIn(label) || costIn(h)); return v ? (h ? h + ' → ' : '') + '≈ ' + v.text : h; } catch (e) { return h; } }
// decisions: every option shows what it is worth
setTimeout(() => { try { Object.keys(DK).forEach(k => { const o0 = DK[k].opts; if (!o0 || o0.__v) return; DK[k].opts = function (d) { return o0.call(this, d).map(o => Object.assign({}, o, { hint: annot(o.hint, o.label) })); }; DK[k].opts.__v = 1; }); } catch (e) { console.warn('clarity opts', e); } }, 0);

// ---- quick plays: always show what you get, in customers and income
const PLAYVAL = { lead: { cust: 200, note: 'about 200 new customers today' } };
function playsText(P) { let h = P.h || ''; if (P.id === 'lead') h = 'About 120–280 new customers today'; if (P.id === 'sig_jack') h = 'Pipeline +5 and about 80 instant customers'; if (P.id === 'sig_zoe') h = 'Brand +5 and about 120 instant sign-ups';
  let cust = 0, inc = 0, tx = '';
  if (P.id === 'lead' || P.id === 'sig_jack' || P.id === 'sig_zoe') { const A = engCalc(); cust = P.id === 'lead' ? 200 : P.id === 'sig_zoe' ? 120 : 80; inc = cust * A.arpu / 1000; if (P.id !== 'lead') { const I = kpiImpact(P.id === 'sig_zoe' ? 'brand' : 'pipeline', 5); cust += I.cust; inc += I.inc; } tx = valText(cust, inc, P.c); }
  else { const v = parseValue(h, P.c); tx = v ? v.text : 'little direct effect on customers or income'; }
  return { h, tx }; }
function playsHTML() { const b = SIM.biz; b.playCd = b.playCd || {};
  return `<div class="sm" style="margin:8px 0 4px"><b>⚡ Quick plays</b> <span class="mut">cheap, instant. Each line shows what it is worth in customers and income</span></div><div class="plays">${PLAYS.map(P => { const l = (b.playCd[P.id] || 0) - SIM.min, a = P.ex ? SIM.byId[P.ex] : null, empty = P.ex && !(a && live(a)), nmx = a ? P.n.replace(/^[^:]+:/, a.name + ':') : P.n, dis = l > 0 || SIM.fin.cash < P.c + 200 || empty, T = playsText(P);
    return `<button class="btn sm ${dis ? 'is-dis' : ''}" data-play="${P.id}" ${dis ? 'aria-disabled="true"' : ''} title="${esc(T.h)}">${P.ic} ${esc(nmx)}<small>${fmtK(P.c)} · ${esc(T.h)}<br><b style="color:#7be07a">≈ ${esc(T.tx)}</b>${l > 0 ? `<br><span style="opacity:.8">⏳ ready in ${Math.ceil(l / 1440)}d</span>` : empty ? '<br>🪑 seat is empty' : ''}</small></button>`; }).join('')}</div>`; }

// ---- why a button does nothing
function whyDisabled(b) { const t = (b.textContent || '').replace(/\s+/g, ' ').trim(), cash = SIM.fin ? SIM.fin.cash : 0;
  const cd = /(\d+)d cooldown|back in (\d+)d|again in (\d+)d|cooling down (\d+)d|ready in (\d+)d|resting (\d+)/i.exec(t); if (cd) return `Still cooling down: ready in ${cd[1] || cd[2] || cd[3] || cd[4] || cd[5] || cd[6]} day(s).`;
  if (/seat is empty|vacant/i.test(t)) return 'That seat is empty. Hire someone for it first.';
  const c = costIn(t); if (c && cash < c + 200) return `Not enough cash: it costs ${f1(c)} and the game keeps a £200k safety buffer. You have ${fmtK(Math.round(cash))}.`;
  if (/focus/i.test(t) && typeof FOC === 'function' && FOC().avail < 1) return 'You are out of Focus today. It refills tomorrow.';
  if (/\b(live|focused|already|done|launched|clear)\b/i.test(t)) return 'That is already active.';
  if (/fill all eight/i.test(t)) return 'Fill all eight executive seats before you start.';
  if (/needs|locked|🔒/i.test(t)) return 'A prerequisite is missing: look for the "Needs …" line on the card.';
  return b.title && !/^Not available/.test(b.title) ? b.title : (c ? 'Not available right now.' : 'Not available right now: a requirement is missing or it is on cooldown.'); }
setInterval(() => { try { document.querySelectorAll('#pop button[disabled],#right button[disabled],#left button[disabled]').forEach(b => { b.setAttribute('aria-disabled', 'true'); b.removeAttribute('disabled'); b.classList.add('is-dis'); }); } catch (e) { } }, 350);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button.is-dis,button[aria-disabled="true"]'); if (!b) return; e.stopPropagation(); e.preventDefault(); toast('🚫', 'Cannot do that yet', whyDisabled(b), 'bad'); }, true);
{ const st = document.createElement('style'); st.textContent = '.is-dis,button[aria-disabled="true"]{opacity:.5;cursor:not-allowed}.plays small{white-space:normal}'; document.head.appendChild(st); }

// ---- customer service coverage: no support staff means more cancellations
function svcCover() { const t = SIM.min | 0; if (svcCover.c && svcCover.t === t >> 5) return svcCover.c; const by = staffFx().by, units = (by.support || 0) + (by.retention || 0) * 1.2 + (by.onboard || 0) * .8, need = Math.max(1, merchants() / 4000); svcCover.t = t >> 5; return svcCover.c = { units, need, cover: units / need }; }
{ const _c = churnM; churnM = function () { const c = svcCover(); return _c() + Math.max(0, 1 - c.cover) * .5 - Math.min(.1, Math.max(0, c.cover - 1) * .1); }; }

// ---- cost levers: renegotiation of fixed overheads
['wider', 'ga', 'oth'].forEach(k => { let v = FIN[k]; Object.defineProperty(FIN, k, { configurable: true, get() { const c = SIM.biz && SIM.biz.cuts && SIM.biz.cuts[k]; return v * (c && SIM.min < c.until ? .88 : 1); }, set(x) { v = x; } }); });
const CUTN = { wider: 'Wider business (premises, outsourced services, insurance)', ga: 'General and admin (finance, legal, software)', oth: 'Other running costs' };
let cxArm = null;
function cxAct(a) { const [k, x, y] = a.split(':'), F = SIM.fin, b = SIM.biz;
  if (k === 'mkt') { F.mkt = +x; toast('📣', 'Marketing set', `×${x}: ${f1(FIN.mkt * F.mkt)} a month. ${+x < 1 ? 'Fewer leads, so fewer new customers.' : 'More leads, so more new customers.'}`); }
  if (k === 'rd') { F.rd = +x; toast('🖥', 'Tech and R&D set', `×${x}: ${f1(FIN.tech * F.rd)} a month. ${+x < 1 ? 'Platform reliability slowly erodes.' : 'Platform reliability improves.'}`); }
  if (k === 'tool') { const ag = SIM.byId[x]; if (ag && ag.tools) { delete ag.tools[y]; toast('🧰', 'Subscription cancelled', 'Saves its monthly cost; that person loses the productivity boost.'); } }
  if (k === 'camp') { const C = CAMP(), lv = campLv(x); if (lv <= 1 || C.bld[x]) return; if (cxArm !== a) { cxArm = a; setTimeout(() => { if (cxArm === a) { cxArm = null; popRefresh && popRefresh(true); } }, 4000); return popRefresh && popRefresh(true); } cxArm = null; const refund = Math.round(CAMP_COST[lv - 1] * .4); C[x] = lv - 1; F.cash += refund; F.ledger.unshift({ min: SIM.min, label: 'Sold office upgrade', amt: -refund }); sfx('coin'); toast('🏢', 'Downsized', `Sold for ${f1(refund)}. Running cost and the output boost both fall.`); }
  if (k === 'neg') { const c = b.cuts = b.cuts || {}, cd = b.cutCd = b.cutCd || {}; if ((cd[x] || 0) > SIM.min) return toast('⏳', 'Too soon', 'Suppliers need a rest before you squeeze them again', 'bad'); if (!spendFocus(1)) return toast('🎯', 'Needs 1 Focus', 'Focus refills tomorrow', 'bad'); c[x] = { until: SIM.min + 45 * 1440 }; cd[x] = SIM.min + 20 * 1440; toast('🤝', 'Renegotiated', `${CUTN[x].split(' (')[0]} is 12% cheaper for 45 days`); }
  popRefresh && popRefresh(true); }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-cx]'); if (t) { cxAct(t.dataset.cx); return; } return _bc.call(this, e); }; }

function moneyHTML() { const F = SIM.fin, b = SIM.biz, A = engCalc(), R = A.R, rate = F.rate, ox = FIN.oncost;
  const staff = SIM.agents.filter(a => live(a)).map(a => ({ a, c: salaryOf(a) / 12 * ox })).sort((x, y) => y.c - x.c), pay = staff.reduce((s, x) => s + x.c, 0);
  let cogs = 0; Object.keys(R).forEach(k => { cogs += R[k].rev * ((FIN.lines[k] || {}).cogs || 0); });
  const tools = []; SIM.agents.forEach(a => { if (!live(a) || typeof enabOf !== 'function') return; enabOf(a).forEach(x => { if (x.k === 'tool' && a.tools && a.tools[x.id]) tools.push({ a, x }); }); });
  const toolSum = tools.reduce((s, t) => s + t.x.run, 0), camp = typeof campRun === 'function' ? campRun() : 0, techBase = Math.max(0, techCost() - toolSum - camp), mk = FIN.mkt * F.mkt;
  const total = cogs + pay + mk + techBase + toolSum + camp + FIN.wider + FIN.ga + FIN.oth, ebitda = A.rev - total, pct = v => A.rev ? Math.round(v / A.rev * 100) + '%' : '–';
  const row = (ic, n, v, note, act) => `<div class="sm" style="display:flex;gap:8px;align-items:center;margin:4px 0;flex-wrap:wrap"><span style="flex:1;min-width:150px">${ic} <b>${n}</b>${note ? `<br><span class="mut">${note}</span>` : ''}</span><b style="font-variant-numeric:tabular-nums">${f1(v)}</b><span class="mut" style="width:34px;text-align:right">${pct(v)}</span>${act ? `<span style="display:flex;gap:4px;flex-wrap:wrap">${act}</span>` : ''}</div>`;
  const bt = (cx, label) => `<button class="btn sm" data-cx="${cx}">${label}</button>`;
  const cut = k => { const c = b.cuts && b.cuts[k], cd = b.cutCd && b.cutCd[k]; return c && SIM.min < c.until ? '<span class="mut">renegotiated: −12% for ' + Math.ceil((c.until - SIM.min) / 1440) + 'd</span>' : bt('neg:' + k, cd && cd > SIM.min ? `🤝 Renegotiate (ready in ${Math.ceil((cd - SIM.min) / 1440)}d)` : '🤝 Renegotiate −12% · 1 Focus'); };
  const mkA = [.7, .85, 1, 1.2].map(v => bt('mkt:' + v, (Math.abs(F.mkt - v) < .01 ? '● ' : '') + '×' + v)).join(''), rdA = [.7, .85, 1].map(v => bt('rd:' + v, (Math.abs((F.rd || 1) - v) < .01 ? '● ' : '') + '×' + v)).join('');
  const campRows = typeof CAMP_B === 'object' ? Object.keys(CAMP_B).map(id => { const lv = campLv(id); if (!CAMP_RUN[lv - 1]) return ''; const refund = Math.round(CAMP_COST[lv - 1] * .4), armed = cxArm === 'camp:' + id; return row(CAMP_B[id][0], CAMP_B[id][1] + ' (' + CAMP_N[lv - 1] + ')', CAMP_RUN[lv - 1], 'running cost. Gives your team +' + Math.round(CAMP_OUT[lv - 1] * 100) + '% output', bt('camp:' + id, armed ? `Confirm: sell for ${f1(refund)}` : `Downsize: get ${f1(refund)} back`)); }).join('') : '';
  const toolRows = tools.map(t => row('🧰', t.x.n, t.x.run, `${t.a.name}: +${Math.round(t.x.b * 100)}% output`, bt(`tool:${t.a.id}:${t.x.id}`, 'Cancel'))).join('');
  const staffRows = staff.slice(0, 12).map(s => `<span class="mut" style="margin-right:8px">${esc(s.a.name)} ${f1(s.c)}</span>`).join('') + (staff.length > 12 ? `<span class="mut">+${staff.length - 12} more</span>` : '');
  // why cash moves
  const c0 = F.cfPrev || F.cfm, cin = c0.in || 0, out = (c0.cogs || 0) + (c0.payroll || 0) + (c0.opex || 0) + (c0.invest || 0), led = F.ledger.filter(l => l.min > SIM.min - 1440).slice(0, 6);
  const dly = F.daily; const prevCash = dly.length ? dly[dly.length - 1].cash : F.cash;
  return `<div class="sm mut" style="margin-bottom:6px">Everything you earn and spend, as a monthly run-rate at today's pace. Revenue is the money customers pay you before costs; EBITDA is what is left. Customers × ARPU = <b>${A.m.toLocaleString('en-GB')} × £${Math.round(A.arpu)} = ${f1(A.m * A.arpu / 1000)}</b> of the revenue (software, payments and banking), plus hardware and other income.</div>
  <div class="tiles4"><div class="ptl"><span>Revenue a month</span><b>${f1(A.rev)}</b></div><div class="ptl"><span>All costs a month</span><b style="color:#ff8a7a">${f1(total)}</b></div><div class="ptl"><span>EBITDA a month</span><b style="color:${ebitda >= 0 ? '#7be07a' : '#ff8a7a'}">${f1s(ebitda)}</b></div><div class="ptl"><span>Per day</span><b>${f1s(ebitda / 30)}</b></div></div>
  <div class="mk-h">🧾 Where the revenue goes <span class="sm mut">£ a month · % of revenue</span></div>
  ${row('📦', 'Cost of sales', cogs, 'hardware, payment processing and service delivery. It rises with revenue')}
  ${row('👥', 'Salaries', pay, staffRows, bt('open:team', '👥 Team: release or restructure'))}
  ${row('📣', 'Marketing', mk, 'buys leads, which become customers', mkA)}
  ${row('🖥', 'Tech and R&D', techBase, 'servers, tools and platform engineering', rdA)}
  ${toolRows}${campRows}
  ${row('🏬', 'Wider business', FIN.wider, 'premises, outsourced services and insurance', cut('wider'))}
  ${row('📑', 'General and admin', FIN.ga, 'finance, legal and software', cut('ga'))}
  ${row('🧩', 'Other running costs', FIN.oth, '', cut('oth'))}
  <div class="mk-h">💵 Why cash can fall while EBITDA is positive</div>
  <div class="sm">Yesterday your cash moved <b style="color:${cin - out >= 0 ? '#7be07a' : '#ff8a7a'}">${f1s(cin - out)}</b>: collected ${f1(cin)}, paid out ${f1(out)} (cost of sales ${f1(c0.cogs || 0)}, salaries ${f1(c0.payroll || 0)}, running costs ${f1(c0.opex || 0)}, one-offs and investments ${f1(c0.invest || 0)}).</div>
  <div class="sm mut" style="margin-top:4px">EBITDA only counts running income and costs. Cash also takes the one-offs (R&D builds, campaigns, fees, legal, rewards), loan repayments and the lag before customers pay you (about 4 days; ${f1(F.ar || 0)} is owed to you right now).</div>
  ${led.length ? `<div class="sm" style="margin-top:6px"><b>Biggest movements in the last day</b></div>${led.map(l => `<div class="sm" style="margin:2px 0">• ${esc(l.label)} <b class="${l.amt > 0 ? 'bad' : 'good'}">${l.amt > 0 ? '−' : '+'}${f1(Math.abs(l.amt))}</b></div>`).join('')}` : '<div class="sm mut" style="margin-top:6px">No one-off movements in the last day.</div>'}`; }

function engineHTML() { const A = engCalc(), F = SIM.fin, K = SIM.kpi, hard = (typeof hardness === 'function' ? hardness() : 1), slide = .0049 * hard * 1440;
  const core = `<div class="tiles4"><div class="ptl"><span>👥 Customers</span><b>${A.m.toLocaleString('en-GB')}</b><span class="sm mut">+${Math.round(A.add)} in, −${Math.round(A.lost)} lost a day (${A.net >= 0 ? '+' : ''}${Math.round(A.net)} net)</span></div><div class="ptl"><span>💳 ARPU</span><b>£${Math.round(A.arpu)}</b><span class="sm mut">per customer a month</span></div><div class="ptl"><span>📈 Revenue</span><b>${f1(A.rev)}</b><span class="sm mut">a month, before costs</span></div><div class="ptl"><span>🏦 Cash</span><b>${fmtK(Math.round(F.cash))}</b><span class="sm mut">EBITDA ${f1s(F.rate.ebitda)}/mo</span></div></div>
  <div class="sm mut" style="margin-top:6px">Customers in per day comes from <b>Brand × Pipeline × Product readiness × your marketing</b> (${Math.round(A.push)} a day) plus referrals from happy customers (${Math.round(A.ref)} a day). Customers lost per day comes from churn (NPS, price, service coverage). Income per customer comes from <b>Product</b> (software and finance) and <b>Platform</b> (payments).</div>`;
  const rows = Object.keys(KWHY).map(k => { const v = K[k] ?? 60, up = kpiImpact(k, 5), dn = kpiImpact(k, -5), own = typeof owner === 'function' ? owner(k) : null, direct = Math.abs(up.cust) > .5 || Math.abs(up.rev) > .2;
    return `<div class="card" style="margin:4px 0"><div class="row" style="gap:6px"><b style="flex:1">${KWHY[k][0]} · ${Math.round(v)}</b><span class="sm mut">${own ? esc(own.name) + ' owns it' : '<span class="bad">⚠ nobody owns it</span>'}</span></div><div class="sm mut">${KWHY[k][1]}</div>
      <div class="sm" style="margin-top:3px">${direct ? `<b>+5 points</b> ≈ <span class="good">${valText(up.cust, up.inc, 0)}</span><br><b>−5 points</b> ≈ <span class="bad">${valText(dn.cust, dn.inc, 0)}</span>` : 'No direct effect on the four core numbers.'}</div></div>`; }).join('');
  const execs = SIM.agents.filter(a => live(a) && !a.def.hired);
  const people = execs.map(a => { const k = a.kpiKey, v = K[k] ?? 60, drop = Math.min(v - 5, 10), I = kpiImpact(k, -drop), mf = typeof moraleF === 'function' ? moraleF(a) : 1;
    return `<div class="sm" style="margin:6px 0"><b>${esc(a.name)}</b> <span class="mut">${esc(a.role)} · keeps ${KN[k] || k} at ${Math.round(v)}</span><br>Happiness ${Math.round(a.engage)}% → works at <b>${Math.round(mf * 100)}%</b> of a normal day. Nobody working on it, ${KN[k] || k} would fall about ${Math.round(slide)} points a day: the first 10 points alone ≈ <span class="bad">${valText(I.cust, I.inc, 0)}</span>. If their happiness dropped to 40% they would deliver about ${Math.round(.25 + 1.5 * Math.pow(.4, 1.3) > 0 ? (.25 + 1.5 * Math.pow(.4, 1.3)) * 100 : 0)}% of a normal day.</div>`; }).join('');
  const vacant = Object.keys(KWHY).filter(k => typeof owner === 'function' && !owner(k) && (KWHY[k][1].indexOf('scorecard') < 0)).map(k => { const I = kpiImpact(k, -Math.min((K[k] ?? 60) - 5, 10)); return `<div class="sm" style="margin:6px 0"><span class="bad">⚠ Nobody owns ${KN[k]}.</span> It falls about ${Math.round(slide)} points a day with nobody working on it: the first 10 points alone ≈ <span class="bad">${valText(I.cust, I.inc, 0)}</span>.</div>`; }).join('');
  const f = staffFx(), by = f.by, cov = svcCover(), kept = A.m * f.churn / 100;
  const spec = `<div class="sm">Specialists: ${Object.keys(by).length ? Object.keys(by).map(k => `${by[k]}× ${HIRE_ROLES[k].role}`).join(', ') : 'none hired'}.</div><div class="sm">🛟 Customer-service coverage: <b>${Math.round(Math.min(2, cov.cover) * 100)}%</b> (${cov.units.toFixed(1)} of about ${cov.need.toFixed(1)} support, retention and onboarding people needed for ${A.m.toLocaleString('en-GB')} customers). ${cov.cover < 1 ? `<span class="bad">The gap adds about ${(Math.max(0, 1 - cov.cover) * .5).toFixed(2)} points of churn a month: ≈ ${Math.round(A.m * Math.max(0, 1 - cov.cover) * .5 / 100)} customers lost a month, ≈ ${f1(A.m * Math.max(0, 1 - cov.cover) * .5 / 100 * A.arpu / 1000)}/mo.</span>` : '<span class="good">Fully covered.</span>'}</div><div class="sm">Your specialists remove ${f.churn.toFixed(2)} points of churn a month: ≈ ${Math.round(kept)} customers kept a month. Payments take-up +${(f.pay * 30 * 100).toFixed(1)} pts a month.</div>`;
  return `<div class="mk-h" style="border-top:0;margin-top:0">🎯 The four numbers that matter</div>${core}
  <div class="mk-h">📊 What each score really does <span class="sm mut">measured live on your business</span></div>${rows}
  <div class="mk-h">🧑‍💼 Your people <span class="sm mut">happiness changes how much they get done</span></div>${people || '<div class="sm mut">No executives yet.</div>'}${vacant}
  <div class="mk-h">🧑‍💻 Specialist staff and coverage</div>${spec}`; }

POPS.money = { t: '💵 Where the money goes', key: 'c', html: () => moneyHTML() };
POPS.engine = { t: '🧭 How your business works', key: 'h', html: () => engineHTML() };
{ const dk = document.getElementById('pdock'); if (dk) { if (!dk.querySelector('[data-pd=money]')) dk.insertAdjacentHTML('beforeend', '<button data-pd="money" title="Where the money goes (C)" aria-label="Where the money goes (C)">💵</button>'); if (!dk.querySelector('[data-pd=engine]')) dk.insertAdjacentHTML('beforeend', '<button data-pd="engine" title="How your business works (H)" aria-label="How your business works (H)">🧭</button>'); } }
document.addEventListener('click', e => { const b = e.target.closest('#pdock [data-pd=money],#pdock [data-pd=engine]'); if (b) { e.stopPropagation(); const id = b.dataset.pd; if (pop && pop.id === id && !popEl().hidden) closePop(); else openPop(id); } }, true);
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-cx^="open:"]'); if (t) { openPop(t.dataset.cx.split(':')[1]); return; } return _bc.call(this, e); }; }

// ---- specialist hires: effects were far too small to ever pay for themselves, so scale them up and show the maths
Object.values(HIRE_ROLES).forEach(T => { const f = T.fx; if (!f || f.__s) return; f.__s = 1; Object.keys(f.kpi || {}).forEach(k => { f.kpi[k] *= 6; }); if (f.churn) f.churn *= 4; if (f.pay) f.pay *= 3; if (f.bank) f.bank *= 3; if (f.innov) f.innov *= 1.5; });
function hireValue(key) { const T = HIRE_ROLES[key], f = T.fx || {}, A = engCalc(), b = SIM.biz, K = SIM.kpi, bits = []; let inc = 0, cust = 0;
  if (f.churn) { const c = A.m * f.churn / 100; cust += c; inc += c * A.arpu / 1000; bits.push(`keeps ${Math.round(c)} customers a month`); }
  if (f.pay) { const p0 = b.pay; b.pay = Math.min(.95, b.pay + f.pay * 30); const B = engCalc(); b.pay = p0; inc += B.rev - A.rev; bits.push(`+${(f.pay * 30 * 100).toFixed(1)} pts of payments take-up a month`); }
  Object.entries(f.kpi || {}).forEach(([k, g]) => { const lift = Math.min(g * 3, 100 - (K[k] ?? 60)), I = kpiImpact(k, lift); cust += I.cust; inc += I.inc; bits.push(`+${g.toFixed(1)} ${KN[k] || k} a day`); });
  if (f.innov) bits.push(`${Math.round(f.innov * 100)}% faster builds`);
  const cost = (T.sal || 60) / 12 * FIN.oncost; return { cost, inc, cust, text: bits.join(', ') }; }
{ const _eh = engineHTML; engineHTML = function () { let h = _eh(); try { const rows = Object.keys(HIRE_ROLES).filter(k => HIRE_ROLES[k].fx).map(k => { const T = HIRE_ROLES[k], v = hireValue(k), net = v.inc - v.cost; return `<div class="sm" style="margin:5px 0;display:flex;gap:8px;flex-wrap:wrap"><span style="flex:1;min-width:150px"><b>${T.role}</b><br><span class="mut">${v.text || 'small effects'}</span></span><span>costs ${f1(v.cost)}/mo</span><span>earns ≈ ${f1(v.inc)}/mo</span><b class="${net >= 0 ? 'good' : 'bad'}">${f1s(net)}</b></div>`; }).join(''); h += `<div class="mk-h">💼 Is the next hire worth it? <span class="sm mut">salary against what they deliver, a month at a time</span></div>${rows}<div class="sm mut">Team tab (T) to hire. Effects grow over their first week and scale with skill and happiness.</div>`; } catch (e) { console.warn(e); } return h; }; POPS.engine.html = () => engineHTML(); }
